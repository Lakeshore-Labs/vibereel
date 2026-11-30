import { useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import { AbsoluteFill, Html5Audio, Sequence, continueRender, delayRender, interpolate, useCurrentFrame } from 'remotion'
import { getAvailableFonts } from '@remotion/google-fonts'
import { WordCaptions, type Caption } from '@lakeshore-labs/video-vibe/components/word-captions'
import { FPS, backdrop, caption, cue, font, hold, motion, sec, sound, weights } from './theme'
import type { Kind, Part, Slice } from '@lakeshore-labs/video-vibe/timeline'
import { createTimeline } from '@lakeshore-labs/video-vibe/timeline'
export type { Kind, Part, Slice, Cue } from '@lakeshore-labs/video-vibe/timeline'
export type { Word, Recorded, BeatProps } from '@lakeshore-labs/video-vibe/film'

// The film's engine: fonts, the backdrop, transitions, a beat's run of parts, its captions and its voice.
// What a part shows lives in src/parts/.

export { FPS, sec }
export type { Caption }

// Beats and the parts inside them overlap by this much; the overlap is where a transition plays.
export const OV = motion.OV

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const

// The brand's two faces, loaded from Google Fonts by the names in brand.json, or the `faces` given; nothing mounts
// until they have.
export const FontGate = ({ children, faces = [[font.display, weights.display], [font.mono, weights.mono]] }: { children: ReactNode; faces?: [family: string, weights: string[]][] }) => {
  const [ready, setReady] = useState(false)
  const [handle] = useState(() => delayRender('brand fonts'))
  useEffect(() => {
    const all = getAvailableFonts()
    const load = async (family: string, w: string[]) => {
      const f = all.find((x) => x.fontFamily === family)
      if (!f) throw new Error(`brand font "${family}" is not a Google font`)
      await (await f.load()).loadFont('normal', { weights: w, subsets: ['latin'] }).waitUntilDone()
    }
    Promise.all(faces.map(([family, w]) => load(family, w))).then(() => {
      setReady(true)
      continueRender(handle)
    })
  }, [handle])
  return ready ? <>{children}</> : null
}

// The one backdrop under the whole film: paper and its ink grid, sliding slowly.
export const Backdrop = () => {
  const f = useCurrentFrame()
  const g = `linear-gradient(${backdrop.grid} 1px, transparent 1px), linear-gradient(90deg, ${backdrop.grid} 1px, transparent 1px)`
  const o = (f * motion.gridDrift) % backdrop.size
  return (
    <AbsoluteFill style={{ background: backdrop.paper }}>
      <AbsoluteFill style={{ backgroundImage: g, backgroundSize: `${backdrop.size}px ${backdrop.size}px`, backgroundPosition: `${-o}px ${-o * 0.5}px` }} />
    </AbsoluteFill>
  )
}

// --- Transitions -------------------------------------------------------------

// 'cut': a hard cut at the end of the overlap; 'none': no motion (both parts show through the overlap).


// How a part looks `q` of the way (0 → 1) through arriving (`dir` 1) or leaving (`dir` -1).
const look = (kind: Kind, q: number, dir: 1 | -1): CSSProperties => {
  const o = 1 - q
  switch (kind) {
    case 'zoom':
      return dir < 0
        ? { transform: `scale(${1 + 0.5 * q * q})`, opacity: 1 - q, filter: `blur(${q * 10}px)` }
        : { transform: `scale(${0.9 + 0.1 * (1 - o * o)})`, opacity: q, filter: `blur(${o * 8}px)` }
    case 'whip':
      return { transform: `translateX(${dir < 0 ? -q * 900 : o * 900}px)`, opacity: dir < 0 ? 1 - q : q, filter: `blur(${(dir < 0 ? q : o) * 12}px)` }
    case 'rise':
      return dir < 0
        ? { transform: `translateY(${-q * 160}px)`, opacity: 1 - q }
        : { transform: `perspective(1600px) translateY(${o * 200}px) rotateX(${o * 12}deg)`, opacity: q }
    case 'collapse':
      return dir < 0
        ? { transform: `scale(${1 - 0.4 * q})`, opacity: 1 - q, filter: `blur(${q * 4}px)` }
        : { transform: `scale(${1.2 - 0.2 * q})`, opacity: q, filter: `blur(${o * 8}px)` }
    case 'drop':
      return dir < 0 ? { transform: `translateY(${q * 240}px)`, opacity: 1 - q } : { transform: `translateY(${-o * 240}px)`, opacity: q }
    case 'fade':
      return { opacity: dir < 0 ? 1 - q : q }
    case 'cut':
      return { opacity: dir < 0 ? 1 : q < 1 ? 0 : 1 }
    default:
      return {}
  }
}

// A part arriving over its first OV frames and leaving over its last.
export const Transit = ({ len, enter = 'fade', exit = 'fade', origin, children }: { len: number; enter?: Kind; exit?: Kind; origin?: string; children: ReactNode }) => {
  const f = useCurrentFrame()
  const inQ = motion.ease(interpolate(f, [0, OV], [0, 1], clamp))
  const outQ = motion.ease(interpolate(f, [len - OV, len], [0, 1], clamp))
  const style = outQ > 0 ? look(exit, outQ, -1) : inQ < 1 ? look(enter, inQ, 1) : {}
  return <AbsoluteFill style={{ ...style, transformOrigin: origin ?? '50% 50%' }}>{children}</AbsoluteFill>
}

// A beat is a run of parts, each overlapping the last by OV.
// `caption`: true captions the beat's line across its captioned parts; a string captions this part with that piece of it.
// `say`: the phrase of the line spoken over this part, from its start; or cues, each `at` frames into the part.
// `keep`: a voiced part never ends early (true), or not before this many frames.
// `settle`: its phrase fades at this part's cut instead of carrying into the next part.
// A cue with `caption: false` is not captioned: its words are already on the screen (the part's headline).
export const { partsLength, starts, timeline } = createTimeline({ fps: FPS, overlap: OV, cue })

// `voice`: public/<beat>/vo.mp3 and its slices. Captions run only over captioned parts: a phrase on an uncaptioned
// part (a title card already showing its words) is not captioned; each phrase holds until the next one, or the end
// of its run of captioned parts.
export const Parts = ({ parts, line, slices = [], voice }: { parts: Part[]; line: string; slices?: Slice[]; voice?: string }) => {
  const at = starts(parts)
  const cap = parts.map((x, i) => (x.caption ? i : -1)).filter((i) => i >= 0)
  const capFrom = cap.length ? at[cap[0]] + OV : 0
  const capTo = cap.length ? at[cap[cap.length - 1]] + parts[cap[cap.length - 1]].len - OV : 0
  const runEnd = (i: number) => {
    let j = i
    while (j + 1 < parts.length && parts[j + 1].caption) j++
    // The beat's last part: its caption goes with the picture, over the exit.
    return at[j] + parts[j].len - (j === parts.length - 1 ? 0 : OV)
  }
  const voiced = !!voice && slices.some((s) => !s.est)
  const pieces = cap.some((i) => typeof parts[i].caption === 'string')
  const shown = slices.filter((s) => parts[s.part].caption === true && s.caption !== false)
  const timed = shown.map((s, i) => {
    const from = Math.max(s.from, at[s.part] + OV)
    const end = parts[s.part].settle ? at[s.part] + parts[s.part].len - OV : runEnd(s.part)
    return { ...s, from, late: ((from - s.from) / FPS) * 1000, to: Math.max(from + 1, Math.min(end, i < shown.length - 1 ? shown[i + 1].from : Infinity)) }
  })
  return (
    <AbsoluteFill>
      {parts.map((x, i) => (
        <Sequence key={i} from={at[i]} durationInFrames={x.len}>
          <Transit len={x.len} enter={x.enter} exit={x.exit} origin={x.origin}>{x.el}</Transit>
        </Sequence>
      ))}
      {voiced && slices.map((s, i) => (
        <Sequence key={`vo-${i}`} from={s.from} durationInFrames={sec(s.b - s.a) + sec(cue.breath)}>
          <Html5Audio src={voice} volume={sound.voice} trimBefore={sec(s.a)} trimAfter={sec(s.b)} />
        </Sequence>
      ))}
      {!pieces && timed.map((p, i) => (
        <Sequence key={`ph-${i}`} from={p.from} durationInFrames={p.to - p.from}>
          <Captions line={p.say} words={voiced ? p.words.map((w) => ({ ...w, startMs: w.startMs - p.late, endMs: w.endMs - p.late })) : undefined} len={p.to - p.from} phrase />
        </Sequence>
      ))}
      {!pieces && !slices.length && line && cap.length > 0 && (
        <Sequence from={capFrom} durationInFrames={capTo - capFrom}>
          <Captions line={line} len={capTo - capFrom} />
        </Sequence>
      )}
      {cap.map((i) => {
        const piece = parts[i].caption
        return typeof piece === 'string' && (
          <Sequence key={`cap-${i}`} from={at[i] + OV} durationInFrames={parts[i].len - 2 * OV}>
            <Captions line={piece} len={parts[i].len - 2 * OV} />
          </Sequence>
        )
      })}
    </AbsoluteFill>
  )
}

// The beat's line, word by word, in one look everywhere: an ink pill, the spoken word lit in the accent (by colour
// only, never scaled, so it keeps the spaces around it). With `words` (a voiced phrase's timings) the lit word
// follows the voice; without, it is paced over `len`. `phrase`: the line is one phrase, kept on one page.
export const Captions = ({ line, words, len, phrase }: { line: string; words?: Caption[]; len: number; phrase?: boolean }) => {
  const f = useCurrentFrame()
  const fade = interpolate(f, [len - hold(0.25), len], [1, 0], clamp)
  const said = line.split(/\s+/).filter(Boolean)
  const per = Math.min(hold(caption.maxWordSec), (len - hold(0.5)) / said.length)
  // Each word lit on its own frame (the voice's, or paced over `len`); the last stays up until the caption goes.
  const timed = words?.length
    ? words.map((w) => ({ text: w.text.trim(), startFrame: Math.round((w.startMs / 1000) * FPS), endFrame: Math.round((w.endMs / 1000) * FPS) }))
    : said.map((text, i) => ({ text, startFrame: Math.round(i * per), endFrame: Math.round((i + 1) * per) }))
  timed[timed.length - 1].endFrame = Math.max(timed[timed.length - 1].endFrame, len)
  return (
    <AbsoluteFill style={{ opacity: fade, pointerEvents: 'none' }}>
      <WordCaptions words={timed} preset={caption.preset} fontFamily={font.display} accentColor={caption.accent} textColor={caption.text} fontSize={caption.fontSize} maxWords={phrase ? timed.length : caption.maxWords} maxChars={phrase ? line.length + 1 : undefined} pageBreakMs={phrase ? 60000 : undefined} activeStyle="color" pillColor={caption.pill} />
    </AbsoluteFill>
  )
}
