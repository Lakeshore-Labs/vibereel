import { Fragment, type CSSProperties } from 'react'
import { fitText, measureText } from '@remotion/layout-utils'
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion'
import { clamp, useFilmStyle } from '../style'


// Type: the eyebrow, the kinetic headline, the full-frame title.

// `*word*` in copy paints that word in the accent.
const marked = (s: string) => s.split(' ').map((w) => ({ w: w.replace(/\*/g, ''), accent: w.includes('*') }))

// The mono, upper-case, tracked label over a headline, with its small accent square.
export const Eyebrow = ({ text, at = 0, size: requestedSize, style }: { text: string; at?: number; size?: number; style?: CSSProperties }) => {
  const { color, hold, motion, radius, type } = useFilmStyle()
  const size = requestedSize ?? type.sizes.eyebrow
  const f = useCurrentFrame()
  const q = interpolate(f, [at, at + hold(0.5)], [0, 1], { ...clamp, easing: motion.ease })
  return (
    <div style={{ ...type.mono, color: color.accent, fontSize: size, display: 'flex', alignItems: 'center', gap: size * 0.7, opacity: q, transform: `translateY(${(1 - q) * 14}px)`, ...style }}>
      <span style={{ width: size * 0.5, height: size * 0.5, background: color.accent, borderRadius: radius.bullet, flexShrink: 0 }} />
      <span style={{ clipPath: `inset(0 ${(1 - q) * 100}% 0 0)` }}>{text}</span>
    </div>
  )
}

// Words that rise into place one by one: the kinetic headline. `*word*` is the accent. Each line stays one line: one
// wider than the headline's width (`w`, or to the right margin when placed at `x`) is set smaller by
// @remotion/layout-utils' fitText, so a title never overflows. With `wrap`, a line wraps within the width instead, at
// its size, its words set 0.22 em apart: copy laid out for a column, such as "Your brand, / on every page." in `w`.
export const Headline = ({ lines, eyebrow, at = 0, size: requestedSize, x, y, w, align = 'left', weight, wrap = false }: { lines: string[]; eyebrow?: string | undefined; at?: number; size?: number; x?: number; y?: number; w?: number; align?: 'left' | 'right' | 'center'; weight?: number; wrap?: boolean }) => {
  const { color, hold, layout, motion, type } = useFilmStyle()
  const f = useCurrentFrame()
  const { fps } = useVideoConfig()
  const fontWeight = weight ?? type.headline.fontWeight
  const within = w ?? (x === undefined ? undefined : layout.W - x - layout.margin)
  const requested = requestedSize ?? type.sizes.headline
  const font = { fontFamily: String(type.headline.fontFamily), fontWeight: fontWeight as number, letterSpacing: String(type.headline.letterSpacing) }
  const size = wrap || within === undefined ? requested : Math.min(requested, ...lines.map((line) => fitLine(marked(line).map((m) => m.w).join(' '), within, font)))
  let n = 0
  return (
    <div style={{ position: x === undefined ? 'relative' : 'absolute', left: x, top: y, width: w, textAlign: align }}>
      {eyebrow && <Eyebrow text={eyebrow} at={at} style={{ marginBottom: size * 0.32, justifyContent: align === 'center' ? 'center' : align === 'right' ? 'flex-end' : 'flex-start' }} />}
      <div style={{ ...type.headline, fontSize: size, fontWeight }}>
        {lines.map((line, li) => (
          <div key={li} style={{ overflow: 'hidden', ...(wrap ? {} : { whiteSpace: 'nowrap' }), paddingBottom: size * 0.1 }}>
            {marked(line).map(({ w: word, accent }, wi) => {
              const s = spring({ frame: f - at - hold(0.25) - n++ * motion.wordStagger, fps, config: motion.wordSpring })
              return (
                <Fragment key={wi}>
                  {wi > 0 && !wrap && ' '}
                  <span style={{ display: 'inline-block', ...(wrap ? { marginRight: size * 0.22 } : {}), transform: `translateY(${(1 - s) * 105}%)`, opacity: s, color: accent ? color.accent : undefined }}>{word}</span>
                </Fragment>
              )
            })}
          </div>
        ))}
      </div>
    </div>
  )
}

// The largest size at which `text` fits `within` px: fitText's estimate scales linearly from 100 px, but a font with
// optical sizes (system-ui is SF Pro on a Mac) sets small text wider, so measure at the estimate and correct.
const fitLine = (text: string, within: number, font: { fontFamily: string; fontWeight: number; letterSpacing: string }) => {
  let size = fitText({ text, withinWidth: within, ...font }).fontSize
  for (let i = 0; i < 3; i++) {
    const width = measureText({ text, fontSize: size, ...font }).width
    if (width <= within) break
    size *= within / width
  }
  return size
}

// A full-frame title: eyebrow, headline centred, an optional mono line under it. `wrap` as for Headline.
export const Title = ({ eyebrow, lines, sub, size: requestedSize, wrap = false }: { eyebrow?: string; lines: string[]; sub?: string; size?: number; wrap?: boolean }) => {
  const { color, hold, layout, type } = useFilmStyle()
  const size = requestedSize ?? type.sizes.title
  const f = useCurrentFrame()
  const subQ = interpolate(f, [hold(0.9), hold(1.4)], [0, 1], clamp)
  return (
    <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center', flexDirection: 'column', padding: layout.margin }}>
      <Headline lines={lines} eyebrow={eyebrow} size={size} w={layout.W - layout.margin * 2} align="center" weight={type.title.fontWeight as number} wrap={wrap} />
      {sub && <div style={{ ...type.mono, fontSize: type.sizes.eyebrow + 4, color: color.body, marginTop: size * 0.2, opacity: subQ }}>{sub}</div>}
    </AbsoluteFill>
  )
}
