import type { ReactNode } from 'react'
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion'
import { color, diagram, font, hold, motion, radius, shadow, type } from '../theme'

// Deployment pieces: the binary as one block, the pieces that collapse into it, the places it runs, the
// organization's boundary, a diagram node, and a thing struck out.

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const

// The product as one block: an ink tile, the accent square, its name and a mono line.
export const Binary = ({ name, sub, size = 44 }: { name: string; sub?: string; size?: number }) => (
  <div style={{ background: color.ink, borderRadius: radius.card, boxShadow: shadow.window, padding: `${size * 0.45}px ${size * 0.7}px`, display: 'flex', alignItems: 'center', gap: size * 0.4, whiteSpace: 'nowrap' }}>
    <span style={{ width: size * 0.42, height: size * 0.42, background: color.accent, flexShrink: 0 }} />
    <div>
      <div style={{ ...type.label, color: color.onInk, fontSize: size, lineHeight: 1 }}>{name}</div>
      {sub && <div style={{ ...type.mono, color: color.onInk, opacity: 0.6, fontSize: size * 0.32, marginTop: size * 0.22 }}>{sub}</div>}
    </div>
  </div>
)

// Pieces that arrive on an ellipse round (x, y) from `at`, then collapse into its centre at `join`, where
// `children` (the one block) springs in.
export const Assemble = ({ pieces, x, y, rx, ry, at, join, children }: { pieces: { label: string; icon: ReactNode }[]; x: number; y: number; rx: number; ry: number; at: number; join: number; children: ReactNode }) => {
  const f = useCurrentFrame()
  const { fps } = useVideoConfig()
  const q = motion.ease(interpolate(f, [join, join + hold(0.6)], [0, 1], clamp))
  const land = join + hold(0.45)
  const s = spring({ frame: f - land, fps, config: motion.spring })
  const ring = interpolate(f, [land, land + hold(0.8)], [0, 1], clamp)
  return (
    <>
      {q < 1 && pieces.map((p, i) => {
        const a = -Math.PI / 2 + (i * 2 * Math.PI) / pieces.length
        const inS = spring({ frame: f - at - i * motion.wordStagger * 2, fps, config: motion.spring })
        const px = x + Math.cos(a) * rx * (1 - q), py = y + Math.sin(a) * ry * (1 - q) + (1 - inS) * 40
        return (
          <div key={p.label} style={{ position: 'absolute', left: px, top: py, transform: `translate(-50%, -50%) scale(${1 - 0.6 * q})`, opacity: Math.min(1, inS * 1.8) * (1 - q) }}>
            <div style={{ background: color.surface, border: `1px solid ${color.line}`, borderRadius: radius.card, boxShadow: shadow.card, padding: '12px 18px', display: 'flex', alignItems: 'center', gap: 12, whiteSpace: 'nowrap', ...type.label, fontSize: 24 }}>
              <span style={{ color: color.accent, display: 'flex' }}>{p.icon}</span>{p.label}
            </div>
          </div>
        )
      })}
      {f >= land && (
        <>
          <div style={{ position: 'absolute', left: x, top: y, width: 520, height: 520, transform: `translate(-50%, -50%) scale(${0.4 + 0.8 * ring})`, border: `2px solid ${color.accent}`, opacity: 1 - ring }} />
          <div style={{ position: 'absolute', left: x, top: y, transform: `translate(-50%, -50%) scale(${0.6 + 0.4 * s})`, opacity: Math.min(1, s * 1.8) }}>{children}</div>
        </>
      )}
    </>
  )
}

// A place the binary runs: a mark (a logo or an icon), a name, a mono line. From `lit` a small copy of the binary
// drops into it and it lights.
export const Target = ({ mark, label, sub, x, y, w, at, lit, badge }: { mark: ReactNode; label: string; sub?: string; x: number; y: number; w: number; at: number; lit: number; badge: ReactNode }) => {
  const f = useCurrentFrame()
  const { fps } = useVideoConfig()
  const inS = spring({ frame: f - at, fps, config: motion.spring })
  const drop = spring({ frame: f - lit, fps, config: { damping: 14, mass: 0.8, stiffness: 120 } })
  const on = f >= lit ? Math.min(1, drop * 1.5) : 0
  if (f < at) return null
  return (
    <div style={{ position: 'absolute', left: x, top: y, width: w, opacity: Math.min(1, inS * 1.8), transform: `translateY(${(1 - inS) * 50}px)` }}>
      {f >= lit && (
        <div style={{ position: 'absolute', left: '50%', top: -58, transform: `translate(-50%, ${(1 - drop) * -220}px)`, opacity: on }}>{badge}</div>
      )}
      <div style={{ background: color.surface, border: `${on ? 2 : 1}px solid ${on ? color.accent : color.line}`, borderRadius: radius.card, boxShadow: shadow.card, padding: '22px 16px 18px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12, textAlign: 'center' }}>
        <div style={{ height: 56, display: 'grid', placeItems: 'center' }}>{mark}</div>
        <div style={{ ...type.label, fontSize: 24, whiteSpace: 'nowrap' }}>{label}</div>
        {sub && <div style={{ ...type.mono, fontSize: 13, color: on ? color.accent : color.muted }}>{sub}</div>}
      </div>
    </div>
  )
}

// The organization's edge: a dashed outline that draws in from `at`, its label on the line.
export const Boundary = ({ x, y, w, h, label, tag, at }: { x: number; y: number; w: number; h: number; label: string; tag?: string; at: number }) => {
  const f = useCurrentFrame()
  const q = motion.ease(interpolate(f, [at, at + hold(diagram.draw * 1.5)], [0, 1], clamp))
  if (q <= 0) return null
  return (
    <div style={{ position: 'absolute', left: x, top: y, width: w, height: h }}>
      <svg width={w} height={h} style={{ position: 'absolute', inset: 0, overflow: 'visible', clipPath: `inset(0 ${(1 - q) * 100}% 0 0)` }}>
        <rect x={0} y={0} width={w} height={h} fill={color.accent} fillOpacity={0.03} stroke={color.accent} strokeWidth={diagram.edge} strokeDasharray="16 12" strokeDashoffset={-f / 3} />
      </svg>
      <div style={{ position: 'absolute', left: 28, top: 0, transform: 'translateY(-50%)', background: color.paper, padding: '0 14px', display: 'flex', alignItems: 'center', gap: 14, opacity: q }}>
        <span style={{ ...type.mono, color: color.accent, fontSize: 20 }}>{label}</span>
        {tag && <span style={{ ...type.mono, fontSize: 14, color: color.onAccent, background: color.accent, padding: '4px 8px' }}>{tag}</span>}
      </div>
    </div>
  )
}

// A diagram node: its marks, a label, a mono line.
export const Node = ({ marks, label, sub, w }: { marks: ReactNode; label: string; sub?: string; w?: number }) => (
  <div style={{ width: w, boxSizing: 'border-box', background: color.surface, border: `1px solid ${color.line}`, borderRadius: radius.card, boxShadow: shadow.card, padding: '14px 20px 14px 14px', display: 'flex', alignItems: 'center', gap: 14, whiteSpace: 'nowrap', fontFamily: font.display }}>
    <div style={{ display: 'flex', gap: 6 }}>{marks}</div>
    <div>
      <div style={{ ...type.label, fontSize: 24, lineHeight: 1.1 }}>{label}</div>
      {sub && <div style={{ ...type.mono, fontSize: 13, marginTop: 5 }}>{sub}</div>}
    </div>
  </div>
)

// Something ruled out: it greys and a line strikes through it from `at`.
export const Struck = ({ at, children }: { at: number; children: ReactNode }) => {
  const f = useCurrentFrame()
  const q = motion.ease(interpolate(f, [at, at + hold(0.4)], [0, 1], clamp))
  return (
    <div style={{ position: 'relative', display: 'inline-flex', alignSelf: 'flex-start' }}>
      <div style={{ display: 'inline-flex', filter: `grayscale(${q})`, opacity: 1 - 0.45 * q }}>{children}</div>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 'calc(50% - 2px)', height: 4, background: color.accent, transform: `scaleX(${q})`, transformOrigin: '0 50%' }} />
    </div>
  )
}
