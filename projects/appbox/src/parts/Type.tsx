import type { CSSProperties } from 'react'
import { AbsoluteFill, Freeze, Sequence, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion'
import { WordWheel } from '@lakeshore-labs/video-vibe/components/word-wheel'
import { clear, color, font, hold, layout, motion, radius, type } from '../theme'

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const

// Type: the eyebrow, the kinetic headline, the full-frame title.

// `*word*` in copy paints that word in the accent.
const marked = (s: string) => s.split(' ').map((w) => ({ w: w.replace(/\*/g, ''), accent: w.includes('*') }))

// The mono, upper-case, tracked label over a headline, with its small accent square.
export const Eyebrow = ({ text, at = 0, size = type.sizes.eyebrow, style }: { text: string; at?: number; size?: number; style?: CSSProperties }) => {
  const f = useCurrentFrame()
  const q = interpolate(f, [at, at + hold(0.5)], [0, 1], { ...clamp, easing: motion.ease })
  return (
    <div style={{ ...type.mono, color: color.accent, fontSize: size, display: 'flex', alignItems: 'center', gap: size * 0.7, opacity: q, transform: `translateY(${(1 - q) * 14}px)`, ...style }}>
      <span style={{ width: size * 0.5, height: size * 0.5, background: color.accent, borderRadius: radius.bullet, flexShrink: 0 }} />
      <span style={{ clipPath: `inset(0 ${(1 - q) * 100}% 0 0)` }}>{text}</span>
    </div>
  )
}

// Words that rise into place one by one: the kinetic headline. `*word*` is the accent.
export const Headline = ({ lines, eyebrow, at = 0, size = type.sizes.headline, x, y, w, align = 'left', weight }: { lines: string[]; eyebrow?: string; at?: number; size?: number; x?: number; y?: number; w?: number; align?: 'left' | 'right' | 'center'; weight?: number }) => {
  const f = useCurrentFrame()
  const { fps } = useVideoConfig()
  let n = 0
  return (
    <div style={{ position: x === undefined ? 'relative' : 'absolute', left: x, top: y, width: w, textAlign: align }}>
      {eyebrow && <Eyebrow text={eyebrow} at={at} style={{ marginBottom: size * 0.32, justifyContent: align === 'center' ? 'center' : align === 'right' ? 'flex-end' : 'flex-start' }} />}
      <div style={{ ...type.headline, fontSize: size, fontWeight: weight ?? type.headline.fontWeight }}>
        {lines.map((line, li) => (
          <div key={li} style={{ overflow: 'hidden', paddingBottom: size * 0.1 }}>
            {marked(line).map(({ w: word, accent }, wi) => {
              const s = spring({ frame: f - at - hold(0.25) - n++ * motion.wordStagger, fps, config: motion.wordSpring })
              return (
                <span key={wi} style={{ display: 'inline-block', marginRight: size * 0.22, transform: `translateY(${(1 - s) * 105}%)`, opacity: s, color: accent ? color.accent : undefined }}>{word}</span>
              )
            })}
          </div>
        ))}
      </div>
    </div>
  )
}

// A full-frame title: eyebrow, headline centred, an optional mono line under it.
export const Title = ({ eyebrow, lines, sub, size = type.sizes.title }: { eyebrow?: string; lines: string[]; sub?: string; size?: number }) => {
  const f = useCurrentFrame()
  const subQ = interpolate(f, [hold(0.9), hold(1.4)], [0, 1], clamp)
  return (
    <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center', flexDirection: 'column', padding: layout.margin }}>
      <Headline lines={lines} eyebrow={eyebrow} size={size} w={layout.W - layout.margin * 2} align="center" weight={type.title.fontWeight as number} />
      {sub && <div style={{ ...type.mono, fontSize: type.sizes.eyebrow + 4, color: color.body, marginTop: size * 0.2, opacity: subQ }}>{sub}</div>}
    </AbsoluteFill>
  )
}


// A lead-in whose last word spins like a reel and stops (snapcn's word-wheel), once per stop: at `stops[k]` frames it
// rolls from the word before to `words[k]`. `x`, `y`: where the lead-in starts and its baseline sits; `size`: its type
// size; `clip`: the band [top, bottom] the column may show in.
export const Wheel = ({ headline, words, stops, x, y, size, clip }: { headline: string; words: string[]; stops: number[]; x: number; y: number; size: number; clip: [number, number] }) => {
  const k = size / ((30.63 * layout.H) / 354) // the scene's lead-in is 30.63 of its 354 rows tall
  const u = layout.H / 354
  const ox = (layout.W - 638 * u) / 2
  const rot = (i: number) => [...words.slice(i), ...words.slice(0, i)].join(', ')
  return (
    <div style={{ position: 'absolute', left: 0, top: clip[0], width: layout.W, height: clip[1] - clip[0], overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: x - (ox + 201.98 * u) * k, top: y - clip[0] - 183.8 * u * k, width: layout.W, height: layout.H, transform: `scale(${k})`, transformOrigin: '0 0' }}>
        {/* the first word holds; each stop after rolls one row, quickly, onto its word, in the accent */}
        <Sequence durationInFrames={stops[1] ?? undefined} layout="none"><Freeze frame={600}><WordWheel headline={headline} words={rot(0)} spin={words.length} theme={clear} fontFamily={font.display} fontWeight={800} wordColor={color.accent} /></Freeze></Sequence>
        {stops.slice(1).map((at, j) => {
          const i = j + 1
          return (
            <Sequence key={i} from={at} durationInFrames={i < stops.length - 1 ? stops[i + 1] - at : undefined} layout="none">
              <WordWheel headline={headline} words={rot(i - 1)} spin={1} speed={2.4} theme={clear} fontFamily={font.display} fontWeight={800} wordColor={color.accent} />
            </Sequence>
          )
        })}
      </div>
    </div>
  )
}
