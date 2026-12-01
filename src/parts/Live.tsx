// Live: a product's own React components (imported from its source, with its data layer faked in memory), running in
// the frame and driven by a script of frames. Each act is something a person does (click, type, double-click) or the
// host does (an upload's progress); by frame f every act at or before f has run, in order, and the frame is taken once
// the components have settled after them. A seek backwards mounts the components again and replays, so a frame shows
// the same thing however it is reached: in order, from the middle of a render's chunk, or scrubbed in Studio. An act
// may aim the cursor at an element: it travels there and clicks as the act runs. Freeze the components' own CSS
// animations and transitions in the project's CSS (`animation: none; transition: none` under the stage), so a frame
// never depends on wall time.
import { useCallback, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { useCurrentFrame, useDelayRender, useVideoConfig } from 'remotion'
import { CursorTrack, type CursorWaypoint } from '../components/snap-cn/cursor-track'

export type Target = string | ((root: HTMLElement) => Element | null | undefined)
export type Act = {
  at: number
  run?: (root: HTMLElement) => void | Promise<void>
  /** The cursor travels to this element, arriving at `at`, and clicks there if `click` (the default). */
  aim?: Target
  click?: boolean
  /** Frames the cursor travels (default 16). */
  travel?: number | undefined
}

const TRAVEL = 16
const lookup = (root: HTMLElement, target: Target): Element | null | undefined =>
  typeof target === 'string' ? root.querySelector(target) : target(root)

/** The element `target` names in the stage now; throws, naming it, if there is none. */
export const find = (root: HTMLElement, target: Target): HTMLElement => {
  const el = lookup(root, target)
  if (!el) throw new Error(`Live: nothing matches ${typeof target === 'string' ? target : 'the target'} at this point of the script`)
  return el as HTMLElement
}

const text = (e: Element) => e.textContent.trim()

/** An element whose text is exactly `value` (trimmed), inside `within` (a selector) if given: the innermost one. */
export const byText = (value: string, within = '*') => (root: HTMLElement) => {
  const all = [...root.querySelectorAll<HTMLElement>(within)]
  return all.reverse().find((e) => text(e) === value && [...e.children].every((c) => text(c) !== value)) ?? all.find((e) => text(e) === value)
}

// Acts. Each finds its element when it runs, so a target is whatever the components show by then.
export const click = (at: number, target: Target, travel?: number): Act => ({
  at, aim: target, travel,
  run: (root) => {
    find(root, target).click()
  },
})
export const dblclick = (at: number, target: Target, travel?: number): Act => ({
  at, aim: target, travel,
  run: (root) => {
    const el = find(root, target)
    el.click()
    el.dispatchEvent(new MouseEvent('dblclick', { bubbles: true, cancelable: true, detail: 2 }))
  },
})
/** The cursor goes to `target` and rests there, without a click. */
export const point = (at: number, target: Target, travel?: number): Act => ({ at, aim: target, travel, click: false })
/** Anything else at frame `at`: what the host does (an upload's progress), through the product's own state. */
export const run = (at: number, fn: (root: HTMLElement) => void | Promise<void>): Act => ({ at, run: fn })

// A controlled input's value as React sees a person type it: the native setter, then an input event.
const setValue = (el: HTMLInputElement | HTMLTextAreaElement, value: string) => {
  const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype
  Object.getOwnPropertyDescriptor(proto, 'value')?.set?.call(el, value)
  el.dispatchEvent(new Event('input', { bubbles: true }))
}
/** Types `value` into the input, a character every `every` frames from `at` (focusing it first, the cursor on it). */
export const typeText = (at: number, target: Target, value: string, every = 1.2): Act[] => [
  {
    at, aim: target,
    run: (root) => {
      find(root, target).focus()
    },
  },
  ...Array.from(value, (_, i): Act => ({
    at: at + 2 + Math.round(i * every),
    run: (root) => {
      setValue(find(root, target) as HTMLInputElement, value.slice(0, i + 1))
    },
  })),
]

// Where an element's centre is in the stage's own px: measured with any 3D transform around the stage (a tilt, a
// perspective entrance) taken off for the moment, and the 2D scale above it divided out.
const centreIn = (stage: HTMLElement, el: Element) => {
  const undo: [HTMLElement, string][] = []
  for (let a: HTMLElement | null = stage; a; a = a.parentElement) {
    const t = a.style.transform
    if (t && /rotate[XYZ3]|perspective|matrix3d|translateZ|translate3d/.test(t)) {
      undo.push([a, t])
      a.style.transform = 'none'
    }
  }
  const s = stage.getBoundingClientRect()
  const e = el.getBoundingClientRect()
  for (const [a, t] of undo) a.style.transform = t
  const k = s.width / stage.offsetWidth || 1
  return { x: (e.left + e.width / 2 - s.left) / k, y: (e.top + e.height / 2 - s.top) / k }
}

const tick = () => new Promise<void>((r) => setTimeout(r, 0))
const paint = () => new Promise<void>((r) => requestAnimationFrame(() => { r() }))
const loaded = (img: HTMLImageElement) => new Promise<void>((r) => {
  img.addEventListener('load', () => { r() }, { once: true })
  img.addEventListener('error', () => { r() }, { once: true })
})
const nothing = () => Promise.resolve()

/** Waits until the components are still: React has committed, `idle` (the data layer) has answered, images decoded,
 *  and `ready` (if given) says the stage may be filmed. */
export async function settle(root: HTMLElement | null, idle: () => Promise<void> = nothing, ready?: (root: HTMLElement) => boolean) {
  for (let round = 0; round < 200; round++) {
    for (let i = 0; i < 3; i++) {
      await tick()
      await idle()
    }
    await paint()
    if (root) {
      // An image the components load lazily is loaded now, and the frame waits for it.
      const pending = [...root.querySelectorAll('img')].filter((img) => {
        if (img.loading === 'lazy') img.loading = 'eager'
        return !img.complete
      })
      await Promise.all(pending.map(loaded))
    }
    if (!root || !ready || ready(root)) return
    await new Promise((r) => setTimeout(r, 20))
  }
  throw new Error('Live: the components did not settle')
}

export type LiveProps = {
  acts: Act[]
  /** The stage's size in px. */
  width: number
  height: number
  children: ReactNode
  /** The data layer's idle: resolves when no request is being answered. */
  idle?: () => Promise<void>
  /** Whether the stage is ready to be filmed (no skeleton, a PDF drawn): polled after each settle. */
  ready?: (root: HTMLElement) => boolean
  /** The cursor's height in stage px; 0: no cursor. */
  cursor?: number
  /** Where the cursor enters from, in stage px. */
  cursorFrom?: { x: number; y: number }
  className?: string
  style?: CSSProperties
}

type Point = { x: number; y: number }

export function Live({ acts, width, height, children, idle, ready, cursor = 30, cursorFrom, className, style }: LiveProps) {
  const f = useCurrentFrame()
  const { width: W, height: H } = useVideoConfig()
  const { delayRender, continueRender, cancelRender } = useDelayRender()
  const rootRef = useRef<HTMLDivElement>(null)
  const [epoch, setEpoch] = useState(0)
  const sorted = useMemo(() => [...acts].sort((a, b) => a.at - b.at), [acts])
  // What has run in this mount: how many acts, and the stage points their aims were measured at.
  const done = useRef({ epoch: -1, applied: 0, aims: new Map<number, Point>() })
  const [aims, setAims] = useState<Map<number, Point>>(new Map())
  const queue = useRef(Promise.resolve())

  const step = useCallback(async (frame: number) => {
    const root = rootRef.current
    if (!root) return
    const state = done.current
    if (state.epoch !== epoch) Object.assign(state, { epoch, applied: 0, aims: new Map() })
    await settle(root, idle, ready)
    const due = sorted.filter((a) => a.at <= frame).length
    for (let i = state.applied; i < due; i++) {
      const act = sorted[i]
      if (!act) break
      if (act.aim && !state.aims.has(i)) state.aims.set(i, centreIn(root, find(root, act.aim)))
      await act.run?.(root)
      await settle(root, idle, ready)
      state.applied = i + 1
    }
    // The cursor is on its way to acts still to come: measure where they are, as the stage is now. An element an
    // earlier act is still to show (a dialog's field) is measured once it is there; only an act's own run fails on a
    // missing element.
    sorted.forEach((a, i) => {
      if (i < due || !a.aim || a.at - (a.travel ?? TRAVEL) > frame || state.aims.has(i)) return
      const el = lookup(root, a.aim)
      if (el) state.aims.set(i, centreIn(root, el))
    })
    setAims(new Map(state.aims))
    await settle(root, idle, ready)
  }, [epoch, idle, ready, sorted])

  useLayoutEffect(() => {
    const state = done.current
    const behind = state.epoch === epoch && sorted.filter((a) => a.at <= f).length < state.applied
    if (behind) {
      // A seek backwards: mount the components afresh and replay up to this frame.
      setEpoch((e) => e + 1)
      return
    }
    const handle = delayRender(`Live acts at frame ${String(f)}`, { timeoutInMilliseconds: 60_000 })
    queue.current = queue.current.then(() => step(f)).then(() => { continueRender(handle) }, (e: unknown) => { cancelRender(e) })
  }, [f, epoch, sorted, step, delayRender, continueRender, cancelRender])

  // The cursor's path, in composition-normalized coordinates of a layer the stage's size in px.
  const path: CursorWaypoint[] = []
  const start = cursorFrom ?? { x: width * 0.7, y: height + 40 }
  const first = sorted.find((a) => a.aim)
  if (cursor > 0 && first) {
    path.push({ at: Math.max(0, first.at - (first.travel ?? TRAVEL) - 10), x: start.x / W, y: start.y / H, duration: 8 })
    sorted.forEach((a, i) => {
      const p = aims.get(i)
      if (!a.aim || !p) return
      const travel = a.travel ?? TRAVEL
      path.push({ at: a.at - travel, x: p.x / W, y: p.y / H, duration: travel, click: a.click !== false })
    })
  }

  return (
    <div className={className} style={{ position: 'relative', width, height, overflow: 'hidden', ...style }}>
      <div key={epoch} ref={rootRef} className="live-stage" style={{ position: 'absolute', inset: 0 }}>
        {children}
      </div>
      {path.length > 1 && (
        <div style={{ position: 'absolute', left: 0, top: 0, width: W, height: H, pointerEvents: 'none', zIndex: 100 }}>
          {/* CursorTrack rings at arrival, so each leg arrives on its act's frame. */}
          <CursorTrack path={path} size={cursor} mode="light" />
        </div>
      )}
    </div>
  )
}
