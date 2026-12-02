import { createContext, useContext, type CSSProperties } from 'react'
import { Easing, staticFile } from 'remotion'
import { defaultDarkTheme, defaultLightTheme, type SnapCnTheme } from './lib/snap-cn-ui/theme'
import { createTimeline } from './timeline'
import type { Recorded } from './artifacts'
import * as z from 'zod/mini'

// interpolate() held at its ends, as every part animates.
export const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
// A still image, rather than a recording's id: a path in the public dir, or the URL of an image imported from assets/.
export const isStill = (s: string) => /\.(png|jpe?g|webp)$/i.test(s)
// Where a still loads from: an imported image's URL as it is, a path in the public dir with staticFile().
export const stillSrc = (s: string) => /^(\/|[a-z][\w+.-]*:)/i.test(s) ? s : staticFile(s)

const defaultPace = {
  transition: 0.7, // s: the overlap where one part hands over to the next
  cameraMove: 1.2, // s: one push or pull of the camera
  establish: 1.0, // s: every shot shows its whole screen this long, after its transition in, before the camera moves
  uiHold: 2.0, // s: a shot holds on its last frame after the footage ends
  titleBase: 1.2, // s: a title holds this long, plus titlePerWord per word
  titlePerWord: 0.36,
  callout: 0.5, // s: a callout's spring in
}
const defaultCue = { lead: 0.3, breath: 0.5, afterPhrase: 0.9, pad: 0.15, wordSec: 0.34 }
// click: volume of @remotion/sfx's mouse click on each cursor click; 0 (the default) is off.
const defaultSound = { music: 0.35, ducked: 0.1, duck: 0.6, voice: 1, fadeOut: 2, tail: 1, click: 0 }

const seconds = z.number().check(z.gte(0))
const color = z.string().check(z.minLength(1), z.describe('CSS colour'))
const partial = <T extends z.core.$ZodLooseShape>(shape: T) => z.exactOptional(z.exactPartial(z.object(shape)))

// createFilmStyle's serializable options: a project's theme (vibereel.config.yaml `theme`). zod/mini, as config.ts:
// a video parses it in the browser.
export const styleSchema = z.strictObject({
  tempo: z.exactOptional(z.number().check(z.positive())),
  mode: z.exactOptional(z.enum(['light', 'dark'])),
  font: z.exactOptional(z.union([z.string(), z.object({ display: z.exactOptional(z.string()), mono: z.exactOptional(z.string()) })])),
  palette: partial({ background: color, surface: color, text: color, body: color, muted: color, line: color, accent: color, primary: color }),
  pace: partial({ transition: seconds, cameraMove: seconds, establish: seconds, uiHold: seconds, titleBase: seconds, titlePerWord: seconds, callout: seconds }),
  sound: partial({ music: seconds, ducked: seconds, duck: seconds, voice: seconds, fadeOut: seconds, tail: seconds, click: seconds }),
  cue: partial({ lead: seconds, breath: seconds, afterPhrase: seconds, pad: seconds, wordSec: seconds }),
})

// The theme's options, plus the frame rate and stage size.
export type FilmStyleOptions = z.input<typeof styleSchema> & {
  fps?: number | undefined
  layout?: { W: number; H: number; margin?: number | undefined } | undefined
}

// The defaults with each given option in place; an option left undefined keeps its default.
function merge<T extends Record<string, unknown>>(defaults: T, given: { [K in keyof T]?: T[K] | undefined } | undefined): T {
  const out = { ...defaults }
  if (given) for (const key of Object.keys(defaults) as (keyof T)[]) {
    const value = given[key]
    if (value !== undefined) out[key] = value
  }
  return out
}

export function createFilmStyle(options: FilmStyleOptions = {}) {
  const { fps: FPS = 30, tempo = 1, mode = 'light' } = options
  if (!Number.isFinite(FPS) || FPS <= 0 || !Number.isFinite(tempo) || tempo <= 0) {
    throw new Error('Film fps and tempo must be positive numbers')
  }
  const base = mode === 'dark' ? defaultDarkTheme : defaultLightTheme
  const p = merge({ background: base.background, surface: base.card, text: base.foreground, body: base.foreground,
    muted: base.mutedForeground, line: base.border, accent: base.primary, primary: base.primary }, options.palette)
  const font = merge({ display: 'system-ui', mono: 'monospace' }, typeof options.font === 'string' ? { display: options.font } : options.font)
  const pace = merge(defaultPace, options.pace)
  const cue = merge(defaultCue, options.cue)
  const sound = merge(defaultSound, options.sound)
  // The stage parts are laid out on. A smaller stage (snapcn's 1280x720) is scaled up to the output size by
  // createComposition; `unit` is its px per 1920x1080 px, so a part's type, margins and cursor keep their share of
  // the frame on any stage.
  const W = options.layout?.W ?? 1920, H = options.layout?.H ?? 1080
  if (!(W > 0 && H > 0)) throw new Error('Film layout W and H must be positive numbers')
  const unit = Math.min(W / 1920, H / 1080)
  const px = (n: number) => Math.round(n * unit * 10) / 10
  const layout = merge({ W, H, margin: px(96) }, options.layout)

  // Seconds → frames, at real time (footage) or scaled by tempo (holds, titles, moves).
  const sec = (s: number) => Math.round(s * FPS)
  const hold = (s: number) => Math.round(s * tempo * FPS)
  const words = (text: string) => text.replace(/[*|]/g, ' ').trim().split(/\s+/).filter(Boolean).length
  // How long a title holds: long enough to read comfortably.
  const titleHold = (...text: string[]) => hold(pace.titleBase + pace.titlePerWord * words(text.join(' ')) + pace.transition)

  const motion = {
    OV: hold(pace.transition),
    cameraMove: hold(pace.cameraMove),
    establish: hold(pace.establish),
    uiHold: hold(pace.uiHold),
    ease: Easing.bezier(0.65, 0, 0.35, 1), // transitions
    camEase: Easing.bezier(0.33, 0, 0.2, 1), // camera: slow in, long settle
    spring: { damping: 20, mass: 1, stiffness: 90 }, // shots and callouts arriving
    wordSpring: { damping: 18, mass: 0.7, stiffness: 110 }, // headline words
    wordStagger: hold(5 / 60), // frames between headline words
    bob: 5 * unit, // px a floating shot drifts
    gridDrift: 0.12, // px per frame the backdrop grid slides
  }

  const color = {
    paper: p.background,
    surface: p.surface,
    ink: p.text,
    body: p.body,
    muted: p.muted,
    line: p.line,
    accent: p.accent,
    primary: p.primary,
    onAccent: p.surface,
    onInk: p.background,
  }

  const type = {
    headline: { fontFamily: font.display, fontWeight: 800, letterSpacing: '-0.035em', lineHeight: 1.0, color: color.ink } as CSSProperties,
    title: { fontFamily: font.display, fontWeight: 900, letterSpacing: '-0.04em', lineHeight: 0.98, color: color.ink } as CSSProperties,
    label: { fontFamily: font.display, fontWeight: 700, letterSpacing: '-0.01em', color: color.ink } as CSSProperties,
    mono: { fontFamily: font.mono, fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.16em', color: color.muted } as CSSProperties,
    sizes: { title: px(150), headline: px(92), sideHeadline: px(84), eyebrow: px(22), chip: px(26), chipSub: px(15), caption: px(40), label: px(24), cursor: px(46) },
  }

  const radius = { window: 6, card: 2, chip: 0, device: 0, bullet: 0 }
  const shadow = {
    window: `0 40px 90px rgba(20,24,27,.16), 0 10px 26px rgba(20,24,27,.10), 0 0 0 1px ${p.line}`,
    card: '0 18px 40px rgba(20,24,27,.12), 0 2px 6px rgba(20,24,27,.06)',
  }
  const chrome = { bar: 0.024, barText: 0.42 }

  const caption = { preset: 'clean' as const, maxWordSec: 0.55, fontSize: type.sizes.caption, pill: color.ink, text: color.onInk, accent: color.accent, maxWords: 9 }
  const snap: Partial<SnapCnTheme> = {
    background: color.paper, foreground: color.ink, card: color.surface, cardForeground: color.ink,
    popover: color.surface, popoverForeground: color.ink, primary: color.accent, primaryForeground: color.onAccent,
    secondary: color.paper, secondaryForeground: color.ink, muted: color.paper, mutedForeground: color.muted,
    accent: color.paper, accentForeground: color.ink, border: color.line, input: color.line, ring: color.accent,
    radius: radius.card, fontFamily: font.display,
  }
  // For a snapcn scene laid over the backdrop rather than on its own page.
  const clear: Partial<SnapCnTheme> = { ...snap, background: 'transparent' }

  const timing = createTimeline({ fps: FPS, overlap: motion.OV, cue })
  const shotLen = (from: number, to: number, holdSeconds = pace.uiHold) => {
    if (!Number.isFinite(holdSeconds) || holdSeconds < 0) throw new Error('Shot holdSeconds must be a nonnegative number of seconds')
    return sec(to - from) + hold(holdSeconds)
  }
  const atRec = (from: number, recorded?: Recorded) => (time: number | string) => {
    if (typeof time === 'number') return sec(time - from)
    const mark = recorded?.events.find(e => e.name === time && (e.type === 'mark' ||
      (e.type === undefined && e.x === undefined && e.y === undefined && e.cmd === undefined)))
    if (!mark) throw new Error(`Missing recording mark "${time}". Check events.json or record the beat again.`)
    return sec(mark.t - from)
  }
  return { FPS, tempo, mode, font, pace, cue, sound, layout, unit, sec, hold, titleHold, motion,
    color, type, radius, shadow, chrome, caption, snap, clear, timing, shotLen, atRec }
}

export type FilmStyle = ReturnType<typeof createFilmStyle>
export const defaultFilmStyle = createFilmStyle()
export const FilmStyleContext = createContext(defaultFilmStyle)
export const useFilmStyle = (): FilmStyle => useContext(FilmStyleContext)
