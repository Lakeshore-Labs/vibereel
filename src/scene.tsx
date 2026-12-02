import type { CSSProperties, ReactNode } from 'react'
import { AbsoluteFill, Freeze, Html5Audio, Sequence, interpolate, useCurrentFrame } from 'remotion'
import type { Caption } from '@remotion/captions'
import { WordCaptions } from './components/snap-cn/word-captions'
import { captionIntervals, type Kind, type ResolvedPart, type Slice } from './timeline'
import { clamp, useFilmStyle } from './style'


// How a part looks `q` of the way (0 → 1) through arriving (`dir` 1) or leaving (`dir` -1).
// Distances are 1920x1080 px, times `u` (the style's unit) on another stage.
const look = (kind: Kind, q: number, dir: 1 | -1, u: number): CSSProperties => {
  const o = 1 - q
  switch (kind) {
    case 'zoom':
      return dir < 0
        ? { transform: `scale(${1 + 0.5 * q * q})`, opacity: 1 - q, filter: `blur(${q * 10}px)` }
        : { transform: `scale(${0.9 + 0.1 * (1 - o * o)})`, opacity: q, filter: `blur(${o * 8}px)` }
    case 'whip':
      return { transform: `translateX(${dir < 0 ? -q * 900 * u : o * 900 * u}px)`, opacity: dir < 0 ? 1 - q : q, filter: `blur(${(dir < 0 ? q : o) * 12}px)` }
    case 'rise':
      return dir < 0
        ? { transform: `translateY(${-q * 160 * u}px)`, opacity: 1 - q }
        : { transform: `perspective(1600px) translateY(${o * 200 * u}px) rotateX(${o * 12}deg)`, opacity: q }
    case 'collapse':
      return dir < 0
        ? { transform: `scale(${1 - 0.4 * q})`, opacity: 1 - q, filter: `blur(${q * 4}px)` }
        : { transform: `scale(${1.2 - 0.2 * q})`, opacity: q, filter: `blur(${o * 8}px)` }
    case 'drop':
      return dir < 0 ? { transform: `translateY(${q * 240 * u}px)`, opacity: 1 - q } : { transform: `translateY(${-o * 240 * u}px)`, opacity: q }
    case 'fade':
      return { opacity: dir < 0 ? 1 - q : q }
    case 'cut':
      return { opacity: dir < 0 ? 1 : q < 1 ? 0 : 1 }
    default:
      return {}
  }
}

// A part arriving over its first OV frames and leaving over its last.
export const Transit = ({ len, enter = 'fade', exit = 'fade', origin, children }: { len: number; enter?: Kind | undefined; exit?: Kind | undefined; origin?: string | undefined; children: ReactNode }) => {
  const f = useCurrentFrame()
  const { motion, unit } = useFilmStyle()
  const OV = motion.OV
  if (!OV) return <AbsoluteFill>{children}</AbsoluteFill>
  const inQ = motion.ease(interpolate(f, [0, OV], [0, 1], clamp))
  const outQ = motion.ease(interpolate(f, [len - OV, len], [0, 1], clamp))
  const style = outQ > 0 ? look(exit, outQ, -1, unit) : inQ < 1 ? look(enter, inQ, 1, unit) : {}
  return <AbsoluteFill style={{ ...style, transformOrigin: origin ?? '50% 50%' }}>{children}</AbsoluteFill>
}

// `voice`: public/<beat>/vo.mp3 and its slices. Captions run only over captioned parts: a phrase on an uncaptioned
// part (a title card already showing its words) is not captioned; each phrase holds until the next one, or the end
// of its run of captioned parts.
export const Parts = ({ parts: given, line, slices = [], voice }: { parts: ResolvedPart[]; line: string; slices?: Slice[]; voice?: string | undefined }) => {
  const { FPS, motion: { OV }, timing: { place }, cue, sec, sound } = useFilmStyle()
  const parts = place(given)
  type Placed = (typeof parts)[number]
  // The last part of the run of captioned parts that `p` (at index i) starts.
  const runOf = (p: Placed, i: number, same: (q: Placed) => boolean) => {
    let last = p
    for (const q of parts.slice(i + 1)) {
      if (!same(q)) break
      last = q
    }
    return last
  }
  const runEnd = (p: Placed, i: number) => {
    const last = runOf(p, i, (q) => q.caption === true)
    // The beat's last part: its caption goes with the picture, over the exit.
    return last.at + last.len - (last === parts.at(-1) ? 0 : OV)
  }
  const voiced = !!voice && slices.some((s) => !s.est)
  const pieces = parts.some(p => typeof p.caption === 'string' && p.caption.length > 0)
  const shown = slices.flatMap((s) => {
    const p = parts[s.part]
    return p?.caption === true && s.caption !== false ? [{ ...s, p }] : []
  })
  const timed = shown.map((s, i) => {
    const from = Math.max(s.from, s.p.at + OV)
    const end = s.p.settle ? s.p.at + s.p.len - OV : runEnd(s.p, s.part)
    return { ...s, from, late: ((from - s.from) / FPS) * 1000, to: Math.max(from + 1, Math.min(end, shown[i + 1]?.from ?? Infinity)) }
  })
  return (
    <AbsoluteFill>
      {parts.map(({ len, el, enter, exit, origin, freezeAt, at }, i) => (
        <Sequence key={i} from={at} durationInFrames={len}>
          <Transit len={len} enter={enter} exit={exit} origin={origin}>
            {freezeAt === undefined ? el : <Freeze frame={freezeAt} active={frame => frame >= freezeAt}>{el}</Freeze>}
          </Transit>
        </Sequence>
      ))}
      {voiced && slices.map((s, i) => (
        <Sequence key={`vo-${i}`} from={s.from} durationInFrames={sec(s.b - s.a) + sec(cue.breath)}>
          <Html5Audio src={voice} volume={sound.voice} trimBefore={sec(s.a)} durationInFrames={sec(s.b) - sec(s.a)} />
        </Sequence>
      ))}
      {!pieces && timed.map((p, i) => (
        <Sequence key={`ph-${i}`} from={p.from} durationInFrames={p.to - p.from}>
          <Captions line={p.say} words={voiced ? p.words.map((w) => ({ ...w, startMs: w.startMs - p.late, endMs: w.endMs - p.late })) : undefined} len={p.to - p.from} accent={p.p.captionAccent} phrase />
        </Sequence>
      ))}
      {parts.map((p, i) => {
        if (Array.isArray(p.caption)) {
          // Hand the caption to the incoming part at its start, even while their pictures overlap.
          const end = parts[i + 1]?.caption ? p.len - OV : p.len
          return captionIntervals(p.caption, end).map(({ from, to, line: text }, j) => (
            <Sequence key={`cap-${i}-${j}`} from={p.at + from} durationInFrames={to - from}>
              <Captions line={text} len={to - from} accent={p.captionAccent} phrase />
            </Sequence>
          ))
        }
        let text: string, end: number
        if (typeof p.caption === 'string') {
          text = p.caption
          end = p.at + p.len - OV
        } else {
          if (p.caption !== true || pieces || slices.length || !line) return null
          // A run of adjacent parts shares the full-line caption if there are no narration cues.
          const sameRun = (other?: Placed) => other?.caption === true && other.captionAccent === p.captionAccent
          if (sameRun(parts[i - 1])) return null
          const last = runOf(p, i, sameRun)
          text = line
          end = last.at + last.len - OV
        }
        const from = p.at + OV
        return text && end > from && (
          <Sequence key={`cap-${i}`} from={from} durationInFrames={end - from}>
            <Captions line={text} len={end - from} accent={p.captionAccent} />
          </Sequence>
        )
      })}
    </AbsoluteFill>
  )
}

// The beat's line, word by word, in one look everywhere: an ink pill, the spoken word lit in the accent (by colour
// only, never scaled, so it keeps the spaces around it). With `words` (a voiced phrase's timings) the lit word
// follows the voice; without, it is paced over `len`. `phrase`: the line is one phrase, kept on one page.
export const Captions = ({ line, words, len, phrase, accent = true }: { line: string; words?: Caption[] | undefined; len: number; phrase?: boolean | undefined; accent?: boolean | undefined }) => {
  const f = useCurrentFrame()
  const { FPS, font, hold, caption } = useFilmStyle()
  const fade = interpolate(f, [len - Math.max(1, hold(0.25)), len], [1, 0], clamp)
  const said = line.split(/\s+/).filter(Boolean)
  const per = Math.max(0, Math.min(hold(caption.maxWordSec), (len - hold(0.5)) / said.length))
  // Each word lit on its own frame (the voice's, or paced over `len`); the last stays up until the caption goes.
  const timed = words?.length
    ? words.map((w) => ({ text: w.text.trim(), startFrame: Math.round((w.startMs / 1000) * FPS), endFrame: Math.round((w.endMs / 1000) * FPS) }))
    : said.map((text, i) => ({ text, startFrame: Math.round(i * per), endFrame: Math.round((i + 1) * per) }))
  const last = timed.at(-1)
  if (!last) return null
  last.endFrame = Math.max(last.endFrame, len)
  return (
    <AbsoluteFill style={{ opacity: fade, pointerEvents: 'none' }}>
      <WordCaptions words={timed} preset={caption.preset} fontFamily={font.display} accentColor={accent ? caption.accent : caption.text} textColor={caption.text} fontSize={caption.fontSize} maxWords={phrase ? timed.length : caption.maxWords} maxChars={phrase ? line.length + 1 : undefined} pageBreakMs={phrase ? 60000 : undefined} activeStyle="color" pillColor={caption.pill} />
    </AbsoluteFill>
  )
}
