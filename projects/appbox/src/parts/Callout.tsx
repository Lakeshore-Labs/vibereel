import type { CSSProperties, ReactNode } from 'react'
import { Easing, Sequence, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion'
import { TextSwap } from '@lakeshore-labs/video-vibe/components/text-swap'
import { TerminalSimulator, type TerminalLine } from '@lakeshore-labs/video-vibe/components/terminal-simulator'
import { clear, color, font, hold, layout, motion, pace, radius, shadow, type } from '../theme'

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const

// --- Callouts: pieces of the UI lifted out of the shot ------------------------

// A card that springs out of (fromX, fromY) to (x, y) at `at`, floats, and leaves at `out`.
export const Pop = ({ at, x, y, from, out, w, children, style }: { at: number; x: number; y: number; from?: [number, number]; out?: number; w?: number; children: ReactNode; style?: CSSProperties }) => {
  const f = useCurrentFrame()
  const { fps } = useVideoConfig()
  if (f < at) return null
  const s = spring({ frame: f - at, fps, config: motion.spring, durationInFrames: hold(pace.callout) })
  const gone = out ? interpolate(f, [out, out + hold(0.3)], [0, 1], clamp) : 0
  const [fx, fy] = from ?? [x, y + 60]
  const px = fx + (x - fx) * s
  const py = fy + (y - fy) * s + Math.sin((f - at) / 40) * 3
  return (
    <div style={{
      position: 'absolute', left: px, top: py, width: w, transform: `scale(${(0.5 + 0.5 * s) * (1 - 0.15 * gone)})`, transformOrigin: '0 0',
      opacity: Math.min(1, s * 2) * (1 - gone), fontFamily: font.display, color: color.ink, ...style,
    }}>{children}</div>
  )
}

export const card: CSSProperties = {
  background: color.surface, border: `1px solid ${color.line}`, borderRadius: radius.card, padding: '16px 20px', boxShadow: shadow.card,
}

// A callout: a square tile (ink, or the accent) with its icon, a label, a mono sub-label.
// `tint`: the icon tile's own colour (a brand's), instead of ink or the accent.
export const Chip = ({ icon, label, sub, accent, tint, size = type.sizes.chip }: { icon?: ReactNode; label: ReactNode; sub?: ReactNode; accent?: boolean; tint?: string; size?: number }) => (
  <div style={{ ...card, display: 'flex', alignItems: 'center', gap: 16, padding: '12px 22px 12px 12px', whiteSpace: 'nowrap' }}>
    {icon && <div style={{ width: size + 22, height: size + 22, borderRadius: radius.chip, background: tint ?? (accent ? color.accent : color.ink), display: 'grid', placeItems: 'center', color: color.onInk, flexShrink: 0 }}>{icon}</div>}
    <div>
      <div style={{ ...type.label, fontSize: size, lineHeight: 1.15 }}>{label}</div>
      {sub && <div style={{ ...type.mono, fontSize: type.sizes.chipSub, marginTop: 6 }}>{sub}</div>}
    </div>
  </div>
)

// A mono button, solid ink or outlined, as on the site.
export const Button = ({ children, solid = true, size = 18 }: { children: ReactNode; solid?: boolean; size?: number }) => (
  <span style={{ ...type.mono, fontSize: size, color: solid ? color.onInk : color.ink, background: solid ? color.ink : 'transparent', border: `1px solid ${color.ink}`, padding: `${size * 0.6}px ${size * 1.2}px`, borderRadius: radius.card, letterSpacing: '0.12em' }}>{children}</span>
)

// A number counting from `a` to `b` between frames `at` and `at + dur`.
export const Count = ({ a = 0, b, at, dur = hold(1), fmt = (n: number) => Math.round(n).toLocaleString('en-US') }: { a?: number; b: number; at: number; dur?: number; fmt?: (n: number) => string }) => {
  const f = useCurrentFrame()
  const q = interpolate(f, [at, at + dur], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) })
  return <>{fmt(a + (b - a) * q)}</>
}

// A snapcn scene that paints a full frame, placed in a box of the frame (scaled, not reflowed).
export const Inset = ({ x, y, scale, children, style }: { x: number; y: number; scale: number; children: ReactNode; style?: CSSProperties }) => (
  <div style={{ position: 'absolute', left: x, top: y, width: layout.W, height: layout.H, transform: `scale(${scale})`, transformOrigin: '0 0', ...style }}>{children}</div>
)


// A chip's label that swaps one text for another at frame `at` (snapcn's text-swap): `from` until then, `to` after.
export const SwapLabel = ({ from, to, at, w, size = 24 }: { from: string; to: string; at: number; w: number; size?: number }) => (
  <span style={{ position: 'relative', display: 'block', width: w, height: size * 1.3 }}>
    <Sequence durationInFrames={at} layout="none">
      <span style={{ ...type.label, fontSize: size, position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{from}</span>
    </Sequence>
    <Sequence from={at} layout="none">
      <TextSwap fromText={from} toText={to} transition="shared-axis-y" fontSize={size} fontWeight={700} fontFamily={font.display} color={color.ink} theme={clear} />
    </Sequence>
  </span>
)

// A terminal typing its commands and printing their output (snapcn's terminal-simulator, its last station), in a
// paper card `w` x `h` at (x, y): the accent bar at its left edge, the text at `scale` of the scene's 44px mono.
// `at`: the frame it starts typing.
export const Terminal = ({ lines, x, y, w, h, scale = 0.5, at = 0 }: { lines: TerminalLine[]; x: number; y: number; w: number; h: number; scale?: number; at?: number }) => (
  <div style={{ ...card, position: 'absolute', left: x, top: y, width: w, height: h, padding: 0, overflow: 'hidden' }}>
    {/* The scene centres its column on the frame: shift it so the bar sits at the card's edge, the lines at its top. */}
    <div style={{ position: 'absolute', left: 6 - 823 * scale, top: 22 - 325 * scale + 4, width: layout.W, height: layout.H, transform: `scale(${scale})`, transformOrigin: '0 0' }}>
      <Sequence from={at} layout="none">
        <TerminalSimulator lines={lines} intro={null} command={null} mode="light" theme={clear} monoFamily={font.mono} accentColor={color.accent} fontSize={18} charsPerFrame={3} zoom={{ enabled: true, scale: 1 }} />
      </Sequence>
    </div>
  </div>
)

// A count-grid's number, large, on a paper band across its card's foot, from frame `at` (once the grid has filled).
export const CountBand = ({ at, label }: { at: number; label: string }) => {
  const f = useCurrentFrame()
  const q = interpolate(f, [at, at + hold(0.3)], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
  const [n, ...rest] = label.split(' ')
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: '10px 18px', background: color.paper, borderTop: `1px solid ${color.line}`, opacity: q, transform: `translateY(${(1 - q) * 16}px)`, display: 'flex', alignItems: 'baseline', gap: 12 }}>
      <span style={{ ...type.title, fontSize: 44, lineHeight: 1, color: color.accent }}>{n}</span>
      <span style={{ ...type.label, fontSize: 22 }}>{rest.join(' ')}</span>
    </div>
  )
}
