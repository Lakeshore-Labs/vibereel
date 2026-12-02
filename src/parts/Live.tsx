// Live: a product's own React components (imported from its source, with its data layer faked in memory), running in
// the frame and driven by a script of frames. Each act is something a person does (click, type, double-click) or the
// host does (an upload's progress); by frame f every act at or before f has run, in order, and the frame is taken once
// the components have settled after them. A seek backwards mounts the components again and replays, so a frame shows
// the same thing however it is reached: in order, from the middle of a render's chunk, or scrubbed in Studio. An act
// may aim the cursor at an element: it travels there and clicks as the act runs. A camera (snapcn screen-recording's
// moves, in the stage's px) establishes the whole UI and pushes in on the element that matters: a move may name its
// target instead of a point, and frames that element as each frame shows it. Freeze the components' own CSS
// animations and transitions in the project's CSS (`animation: none; transition: none` under the stage), so a frame
// never depends on wall time.
import { useCallback, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { getInputProps, useCurrentFrame, useDelayRender, useVideoConfig } from 'remotion'
import { CursorTrack, type CursorWaypoint } from '../components/snap-cn/cursor-track'
import { cameraPoseAt, clampFocus, type CameraMove } from '../components/snap-cn/screen-recording'
import { rectsLog, rectsProp, type Measured, type RectsReport } from './probe'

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

type Rect = { x: number; y: number; w: number; h: number }

// Where an element is in the stage's own px: measured with any 3D transform around the stage (a tilt, a perspective
// entrance) taken off for the moment, and the 2D scale above it (the film's, the camera's) divided out.
const rectIn = (stage: HTMLElement, el: Element): Rect => {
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
  return { x: (e.left - s.left) / k, y: (e.top - s.top) / k, w: e.width / k, h: e.height / k }
}
// `review --frame <n> --rects`: each selector's first match in the stage, in stage px, and how many match.
const measure = (stage: HTMLElement, selector: string): Measured => {
  try {
    const all = stage.querySelectorAll(selector)
    const el = all[0]
    if (!el) return { selector, count: 0 }
    const r = rectIn(stage, el)
    return { selector, count: all.length, x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.w), h: Math.round(r.h) }
  } catch {
    return { selector, count: 0, error: 'not a valid selector' }
  }
}
const requestedRects = (): string[] | undefined => {
  const value = getInputProps()[rectsProp]
  return Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : undefined
}
const centreIn = (stage: HTMLElement, el: Element) => {
  const r = rectIn(stage, el)
  return { x: r.x + r.w / 2, y: r.y + r.h / 2 }
}

/** A camera move: snapcn screen-recording's `{ at, duration, zoom, x, y }`, with the focus in the stage's px. With
 *  `target` (an element, or several: their union) the move frames that element: the focus is its centre and, unless
 *  `zoom` is given, the zoom fits it with `pad` px around it. It is measured in every frame, as that frame shows it, so
 *  the camera follows it as it grows or moves, and keeps its last place if it goes. While it has not been in the page
 *  (a dialog not open yet, a frame rendered alone that the acts do not bring it to), the move takes `fallback`, or is
 *  skipped and the camera holds the pose it had. */
export type LiveMove = {
  at: number
  /** Frames the move takes (default 25). */
  duration?: number | undefined
  zoom?: number | undefined
  x?: number | undefined
  y?: number | undefined
  target?: Target | Target[] | undefined
  /** Stage px kept around a target (default 32). */
  pad?: number | undefined
  /** The most a target's fit may zoom (default 2.5). */
  maxZoom?: number | undefined
  /** The pose, in stage px, while `target` is not in the page; without it the camera holds its last pose. */
  fallback?: { zoom?: number | undefined; x?: number | undefined; y?: number | undefined } | undefined
}

const PAD = 32
const STILL: LiveMove[] = []
const MAX_ZOOM = 2.5
// The union of the targets' rects; undefined while one of them is missing.
const targetRect = (root: HTMLElement, target: Target | Target[]): Rect | undefined => {
  const els = (Array.isArray(target) ? target : [target]).map((t) => lookup(root, t))
  const found = els.filter((e): e is Element => !!e)
  if (found.length < els.length) return undefined
  const rects = found.map((e) => rectIn(root, e))
  const x = Math.min(...rects.map((r) => r.x)), y = Math.min(...rects.map((r) => r.y))
  return { x, y, w: Math.max(...rects.map((r) => r.x + r.w)) - x, h: Math.max(...rects.map((r) => r.y + r.h)) - y }
}
/** The move's pose in the stage's px: its own, or its target's framing. */
const framing = (move: LiveMove, r: Rect | undefined, width: number, height: number) => {
  if (!r) return move.target ? { ...move.fallback } : { zoom: move.zoom, x: move.x, y: move.y }
  const pad = move.pad ?? PAD
  const fit = Math.min(width / (r.w + 2 * pad), height / (r.h + 2 * pad), move.maxZoom ?? MAX_ZOOM)
  return { zoom: move.zoom ?? Math.max(1, fit), x: move.x ?? r.x + r.w / 2, y: move.y ?? r.y + r.h / 2 }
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
  /** Camera moves over the stage: establish the whole UI, push in on what matters, pull back. */
  camera?: LiveMove[]
  /** The cursor's height in stage px; 0: no cursor. */
  cursor?: number
  /** Where the cursor enters from, in stage px. */
  cursorFrom?: { x: number; y: number }
  className?: string
  style?: CSSProperties
}

type Point = { x: number; y: number }

export function Live({ acts, width, height, children, idle, ready, camera = STILL, cursor = 30, cursorFrom, className, style }: LiveProps) {
  const f = useCurrentFrame()
  const { width: W, height: H } = useVideoConfig()
  const { delayRender, continueRender, cancelRender } = useDelayRender()
  const rootRef = useRef<HTMLDivElement>(null)
  const [epoch, setEpoch] = useState(0)
  const sorted = useMemo(() => [...acts].sort((a, b) => a.at - b.at), [acts])
  // What has run in this mount: how many acts, the stage points their aims were measured at, and the rects of the
  // camera's targets.
  const done = useRef({ epoch: -1, applied: 0, aims: new Map<number, Point>(), shots: new Map<number, Rect>(), missed: new Set<number>() })
  const [seen, setSeen] = useState({ aims: new Map<number, Point>(), shots: new Map<number, Rect>() })
  const { aims, shots } = seen
  const moves = useMemo(() => [...camera].sort((a, b) => a.at - b.at), [camera])
  const queue = useRef(Promise.resolve())

  const step = useCallback(async (frame: number) => {
    const root = rootRef.current
    if (!root) return
    const state = done.current
    if (state.epoch !== epoch) Object.assign(state, { epoch, applied: 0, aims: new Map(), shots: new Map(), missed: new Set() })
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
    // The camera's targets, measured as this frame shows them, once the stage has settled: the frame and its framing
    // agree however the stage got here (in order, or a render starting past the move while a stream still arrives).
    await settle(root, idle, ready)
    moves.forEach((m, j) => {
      if (!m.target || m.at > frame) return
      const r = targetRect(root, m.target)
      if (r) state.shots.set(j, r)
      else if (!state.shots.has(j) && !state.missed.has(j)) {
        // Not an error: the frame is still taken, with the move's fallback or the pose the camera had. Said once a mount.
        state.missed.add(j)
        const missing = (Array.isArray(m.target) ? m.target : [m.target]).find((t) => !lookup(root, t))
        console.warn(`Live: the camera's target ${typeof missing === 'string' ? missing : '(a function)'} is not in the page at frame ${String(frame)} (its move starts at ${String(m.at)}): ${m.fallback ? 'using its fallback' : 'holding the last pose'}`)
      }
    })
    setSeen({ aims: new Map(state.aims), shots: new Map(state.shots) })
    await settle(root, idle, ready)
    const selectors = requestedRects()
    if (selectors) {
      const report: RectsReport = { frame, width: root.offsetWidth, height: root.offsetHeight, rects: selectors.map((sel) => measure(root, sel)) }
      console.log(rectsLog + JSON.stringify(report))
    }
  }, [epoch, idle, ready, sorted, moves])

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

  // The camera: each move's pose in 0–1 of the stage, eased by snapcn's screen-recording. A target never measured is
  // a move still to come, or one whose element is not in the page: its fallback, or no move (the last pose holds).
  const track: CameraMove[] = moves.flatMap((m, j) => {
    if (m.target && !shots.has(j) && !m.fallback) return []
    const p = framing(m, shots.get(j), width, height)
    return [{ at: m.at, ...(m.duration === undefined ? {} : { duration: m.duration }), zoom: p.zoom, x: p.x === undefined ? undefined : p.x / width, y: p.y === undefined ? undefined : p.y / height }]
  })
  const pose = cameraPoseAt(f, track)
  const tx = (0.5 - clampFocus(pose.x, pose.zoom) * pose.zoom) * width
  const ty = (0.5 - clampFocus(pose.y, pose.zoom) * pose.zoom) * height

  return (
    <div className={className} style={{ position: 'relative', width, height, overflow: 'hidden', ...style }}>
      <div style={{ position: 'absolute', inset: 0, transformOrigin: '0 0', transform: pose.zoom === 1 && !tx && !ty ? undefined : `translate(${tx}px, ${ty}px) scale(${pose.zoom})` }}>
        <div key={epoch} ref={rootRef} className="live-stage" style={{ position: 'absolute', inset: 0 }}>
          {children}
        </div>
        {path.length > 1 && (
          <div style={{ position: 'absolute', left: 0, top: 0, width: W, height: H, pointerEvents: 'none', zIndex: 100 }}>
            {/* CursorTrack rings at arrival, so each leg arrives on its act's frame. */}
            <CursorTrack path={path} size={cursor / pose.zoom} mode="light" />
          </div>
        )}
      </div>
    </div>
  )
}
