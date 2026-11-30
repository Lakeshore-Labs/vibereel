import type { CSSProperties } from 'react'
import { Easing } from 'remotion'
import brand from '../brand.json'
import type { SnapCnTheme } from '@lakeshore-labs/video-vibe/theme'

// The film's one look and one clock. Everything that paints or times a frame reads it from here;
// brand.json is the source, so editing brand.json and re-rendering restyles the whole film.

export const FPS = 60

// --- Pace ---------------------------------------------------------------------
// 1 is the calm keynote pace; 0.8 is faster, 1.2 slower. Holds, titles, camera moves and
// transitions all scale with it; footage always plays at real speed.
export const tempo = 0.85

export const pace = {
  transition: 0.7, // s: the overlap where one part hands over to the next
  cameraMove: 1.2, // s: one push or pull of the camera
  establish: 1.0, // s: every shot shows its whole screen this long, after its transition in, before the camera moves
  uiHold: 2.0, // s: a shot holds on its last frame after the footage ends
  titleBase: 1.2, // s: a title holds this long, plus titlePerWord per word
  titlePerWord: 0.36,
  callout: 0.5, // s: a callout's spring in
}

// Seconds → frames, at real time (footage) or scaled by tempo (holds, titles, moves).
export const sec = (s: number) => Math.round(s * FPS)
export const hold = (s: number) => Math.round(s * tempo * FPS)
const words = (text: string) => text.replace(/[*|]/g, ' ').trim().split(/\s+/).filter(Boolean).length
// How long a title holds: long enough to read comfortably.
export const titleHold = (...text: string[]) => hold(pace.titleBase + pace.titlePerWord * words(text.join(' ')) + pace.transition)

export const motion = {
  OV: hold(pace.transition),
  cameraMove: hold(pace.cameraMove),
  establish: hold(pace.establish),
  uiHold: hold(pace.uiHold),
  ease: Easing.bezier(0.65, 0, 0.35, 1), // transitions
  camEase: Easing.bezier(0.33, 0, 0.2, 1), // camera: slow in, long settle
  spring: { damping: 20, mass: 1, stiffness: 90 }, // shots and callouts arriving
  wordSpring: { damping: 18, mass: 0.7, stiffness: 110 }, // headline words
  wordStagger: Math.round(5 * tempo), // frames between headline words
  bob: 5, // px a floating shot drifts
  gridDrift: 0.12, // px per frame the backdrop grid slides
}

// --- Colour -------------------------------------------------------------------
const p = brand.palette
const grid = brand.grid
export const color = {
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
  grid: grid.color,
}

// --- Type ---------------------------------------------------------------------
export const font = { display: brand.font, mono: brand.mono }
export const weights = { display: ['400', '500', '600', '700', '800', '900'], mono: ['400', '500', '600'] }

export const type = {
  headline: { fontFamily: font.display, fontWeight: 800, letterSpacing: '-0.035em', lineHeight: 1.0, color: color.ink } as CSSProperties,
  title: { fontFamily: font.display, fontWeight: 900, letterSpacing: '-0.04em', lineHeight: 0.98, color: color.ink } as CSSProperties,
  label: { fontFamily: font.display, fontWeight: 700, letterSpacing: '-0.01em', color: color.ink } as CSSProperties,
  // IBM Plex Mono, upper case, tracked: eyebrows, sub-labels, buttons.
  mono: { fontFamily: font.mono, fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.16em', color: color.muted } as CSSProperties,
  sizes: { title: 150, headline: 92, sideHeadline: 84, eyebrow: 22, chip: 26, chipSub: 15, caption: 40 },
}

// --- Shape --------------------------------------------------------------------
export const radius = { window: 6, card: 2, chip: 0, device: 0, bullet: 0 }
export const shadow = {
  window: `0 40px 90px rgba(20,24,27,.16), 0 10px 26px rgba(20,24,27,.10), 0 0 0 1px ${p.line}`,
  card: '0 18px 40px rgba(20,24,27,.12), 0 2px 6px rgba(20,24,27,.06)',
}
// The design space every part lays out in; `output` is the rendered size. 3840x2160 renders a 4K master of
// the same film (the stage scales, the 4K footage stays sharp).
export const layout = { W: 1920, H: 1080, margin: 96 }
export const output = { width: 1920, height: 1080 }
// The slim address bar over a standalone page, as a share of the page's width; its type in the mono.
export const chrome = { bar: 0.024, barText: 0.42 }
// A diagram's edges and the packets that travel them.
export const diagram = { edge: 3, packet: 14, draw: 0.8, travel: 1.1 }

// --- Captions -----------------------------------------------------------------
export const caption = { preset: 'clean' as const, maxWordSec: 0.55, fontSize: type.sizes.caption, pill: color.ink, text: color.onInk, accent: color.accent, maxWords: 9 }

// --- Sound: public/<beat>/music.mp3 and public/<beat>/vo.mp3 in their beat --------------------------
// The music sits at `music`, drops to `ducked` while a beat's voice plays, easing over `duck` seconds, and fades out
// over the film's last `fadeOut` seconds. A cue runs `tail` seconds past its beat (scripts/music.mjs reads it here);
// it plays while its beat is within `tail` of the length it was made for.
export const sound = { music: 0.35, ducked: 0.1, duck: 0.6, voice: 1, fadeOut: 2, tail: 1 }

// --- Voice cues: a part's `say` phrase plays from public/<beat>/vo.mp3 when the part (or its cue) begins ------
// Seconds, real time. `lead`: after the cue, before the phrase. `breath`: a part holds at least this long past its
// phrase. `afterPhrase`: a part with a phrase ends this long after its last one (unless it sets `keep`, a floor
// where its footage must finish an action). `pad`: audio kept around a phrase's words, so no word is clipped.
// `wordSec`: an unvoiced phrase is timed as if spoken at this many seconds a word.
export const cue = { lead: 0.3, breath: 0.5, afterPhrase: 0.9, pad: 0.15, wordSec: 0.34 }

// --- Backdrop -----------------------------------------------------------------
export const backdrop = { paper: color.paper, grid: color.grid, size: grid.size, wallpaper: brand.wallpaper }

// --- snapcn: its tokens in the brand ------------------------------------------
export const snap: Partial<SnapCnTheme> = {
  background: color.paper, foreground: color.ink, card: color.surface, cardForeground: color.ink,
  popover: color.surface, popoverForeground: color.ink, primary: color.accent, primaryForeground: color.onAccent,
  secondary: color.paper, secondaryForeground: color.ink, muted: color.paper, mutedForeground: color.muted,
  accent: color.paper, accentForeground: color.ink, border: color.line, input: color.line, ring: color.accent,
  radius: radius.card, fontFamily: font.display,
}
// For a snapcn scene laid over the backdrop rather than on its own page.
export const clear: Partial<SnapCnTheme> = { ...snap, background: 'transparent' }
export const mode = 'light' as const

export const brandName = brand.name
export const brandDomain = brand.domain
export const mark = brand.mark
