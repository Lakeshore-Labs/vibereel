import type { ReactNode } from 'react'
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion'
import { color, diagram, font, hold, motion } from '../theme'

// A diagram: nodes that spring in at their frame, edges that draw themselves between them, and packets that
// travel an edge (with an optional label riding along). Positions are node centres in frame px.

export type DNode = { id: string; x: number; y: number; at: number; el: ReactNode }
export type Edge = { a: string; b: string; at: number; bend?: number; dashed?: boolean }
// `span`: the stretch of the edge it travels, 0–1 (default all of it).
export type Packet = { a: string; b: string; at: number; dur?: number; label?: ReactNode; bend?: number; span?: [number, number] }

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
type P = { x: number; y: number }

// A gentle curve from a to b; `bend` pushes its middle sideways, in px.
const control = (a: P, b: P, bend = 0): P => {
  const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1
  return { x: (a.x + b.x) / 2 - (dy / d) * bend, y: (a.y + b.y) / 2 + (dx / d) * bend }
}
const point = (a: P, c: P, b: P, t: number): P => ({ x: (1 - t) ** 2 * a.x + 2 * (1 - t) * t * c.x + t * t * b.x, y: (1 - t) ** 2 * a.y + 2 * (1 - t) * t * c.y + t * t * b.y })

export const Diagram = ({ nodes, edges = [], packets = [] }: { nodes: DNode[]; edges?: Edge[]; packets?: Packet[] }) => {
  const f = useCurrentFrame()
  const { fps } = useVideoConfig()
  const at = Object.fromEntries(nodes.map((n) => [n.id, n]))
  // An edge glows while a packet is on it.
  const busy = (e: Edge) => packets.some((p) => ((p.a === e.a && p.b === e.b) || (p.a === e.b && p.b === e.a)) && f >= p.at && f <= p.at + hold(p.dur ?? diagram.travel) + hold(0.3))
  return (
    <AbsoluteFill>
      <svg width="100%" height="100%" style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
        {edges.map((e) => {
          const a = at[e.a], b = at[e.b], c = control(a, b, e.bend)
          const q = motion.ease(interpolate(f, [e.at, e.at + hold(diagram.draw)], [0, 1], clamp))
          if (q <= 0) return null
          const hot = busy(e)
          return (
            <path key={`${e.a}-${e.b}`} d={`M${a.x},${a.y} Q${c.x},${c.y} ${b.x},${b.y}`} fill="none" pathLength={1}
              stroke={hot ? color.accent : color.ink} strokeOpacity={hot ? 1 : 0.35} strokeWidth={diagram.edge * (hot ? 1.6 : 1)}
              strokeDasharray={e.dashed ? '0.012 0.012' : `${q} 1`} strokeDashoffset={e.dashed ? -f / 600 : 0} />
          )
        })}
      </svg>
      {nodes.map((n) => {
        const s = spring({ frame: f - n.at, fps, config: motion.spring })
        if (f < n.at) return null
        return (
          <div key={n.id} style={{ position: 'absolute', left: n.x, top: n.y, transform: `translate(-50%, -50%) scale(${0.6 + 0.4 * s})`, opacity: Math.min(1, s * 1.8) }}>{n.el}</div>
        )
      })}
      {packets.map((p, i) => {
        const len = hold(p.dur ?? diagram.travel)
        const t = motion.ease(interpolate(f, [p.at, p.at + len], [0, 1], clamp))
        const vis = interpolate(f, [p.at - 4, p.at, p.at + len, p.at + len + hold(0.25)], [0, 1, 1, 0], clamp)
        if (vis <= 0) return null
        const a = at[p.a], b = at[p.b]
        // The same curve as its edge, whichever way it travels.
        const bend = p.bend ?? edges.find((e) => e.a === p.a && e.b === p.b)?.bend ?? -(edges.find((e) => e.a === p.b && e.b === p.a)?.bend ?? 0)
        const [s0, s1] = p.span ?? [0, 1]
        const pt = point(a, control(a, b, bend), b, s0 + (s1 - s0) * t)
        const r = diagram.packet
        return (
          <div key={i} style={{ position: 'absolute', left: pt.x, top: pt.y, opacity: vis, transform: 'translate(-50%, -50%)' }}>
            <div style={{ width: r * 2, height: r * 2, borderRadius: r, background: color.accent, boxShadow: `0 0 0 ${r * 0.6}px ${color.accent}33, 0 0 ${r * 2}px ${color.accent}` }} />
            {/* The label rides above the packet. */}
            {p.label && <div style={{ position: 'absolute', left: r, bottom: r * 3, transform: 'translateX(-50%)', whiteSpace: 'nowrap', fontFamily: font.display }}>{p.label}</div>}
          </div>
        )
      })}
    </AbsoluteFill>
  )
}
