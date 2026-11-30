import { Mail } from 'lucide-react'
import { spring, useCurrentFrame, useVideoConfig } from 'remotion'
import { color, font, hold, motion, radius, shadow, type } from '../theme'

// Mock artefacts of work done by hand: a messy pile of emails, a half-filled spreadsheet. Each piece springs in
// at its own frame, from `at` on a stagger.

const useArrive = (start: number) => {
  const f = useCurrentFrame()
  const { fps } = useVideoConfig()
  return f < start ? -1 : spring({ frame: f - start, fps, config: motion.spring })
}

export type Email = { from: string; subject: string; time: string }

const EmailCard = ({ e, at, i, w }: { e: Email; at: number; i: number; w: number }) => {
  const s = useArrive(at)
  if (s < 0) return null
  // The pile is messy: each card a little off, a little turned.
  const jx = [0, 22, -12, 30, 8][i % 5]
  const rot = [-2, 1.6, -1.2, 2.4, -0.6][i % 5]
  return (
    <div style={{
      position: 'absolute', left: jx, top: i * 76, width: w, opacity: Math.min(1, s * 1.8),
      transform: `translate(${(1 - s) * 260}px, ${(1 - s) * -40}px) rotate(${rot * s + (1 - s) * 8}deg)`,
      background: color.surface, border: `1px solid ${color.line}`, borderRadius: radius.card, boxShadow: shadow.card,
      padding: '16px 20px', display: 'flex', gap: 16, alignItems: 'center', fontFamily: font.display,
    }}>
      <span style={{ width: 40, height: 40, background: i === 1 ? color.accent : color.ink, display: 'grid', placeItems: 'center', flexShrink: 0 }}>
        <Mail size={20} color={color.onInk} />
      </span>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', ...type.mono, fontSize: 13 }}><span>{e.from}</span><span>{e.time}</span></div>
        <div style={{ ...type.label, fontSize: 24, marginTop: 4, whiteSpace: 'nowrap' }}>{e.subject}</div>
      </div>
    </div>
  )
}

export const EmailStack = ({ emails, x, y, w = 540, at = 0, stagger = hold(0.35) }: { emails: Email[]; x: number; y: number; w?: number; at?: number; stagger?: number }) => (
  <div style={{ position: 'absolute', left: x, top: y }}>
    {emails.map((e, i) => <EmailCard key={e.subject} e={e} i={i} w={w} at={at + i * stagger} />)}
  </div>
)

const Row = ({ cells, at, widths, head }: { cells: string[]; at: number; widths: number[]; head?: boolean }) => {
  const s = useArrive(at)
  if (s < 0) return null
  return (
    <div style={{ display: 'flex', opacity: Math.min(1, s * 1.8), transform: `translateY(${(1 - s) * 16}px)` }}>
      {cells.map((c, i) => (
        <div key={i} style={{
          width: widths[i], height: 44, padding: '0 12px', display: 'flex', alignItems: 'center', borderRight: `1px solid ${color.line}`, borderBottom: `1px solid ${color.line}`,
          ...(head ? { ...type.mono, fontSize: 12, background: color.paper } : { fontFamily: font.mono, fontSize: 16, color: color.ink }),
          // A blank cell is the work nobody did yet.
          background: head ? color.paper : c ? undefined : 'rgba(232,78,27,0.07)',
          whiteSpace: 'nowrap', overflow: 'hidden',
        }}>{c}</div>
      ))}
    </div>
  )
}

export const Sheet = ({ name, cols, rows, x, y, widths, at = 0, stagger = hold(0.25), rotate = 0 }: { name: string; cols: string[]; rows: string[][]; x: number; y: number; widths: number[]; at?: number; stagger?: number; rotate?: number }) => {
  const s = useArrive(at)
  if (s < 0) return null
  return (
    <div style={{
      position: 'absolute', left: x, top: y, background: color.surface, boxShadow: shadow.window, border: `1px solid ${color.line}`, borderRadius: radius.card,
      opacity: Math.min(1, s * 1.8), transform: `translateY(${(1 - s) * 80}px) rotate(${rotate}deg)`,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 14px', borderBottom: `1px solid ${color.line}`, fontFamily: font.mono, fontSize: 14, color: color.body }}>
        <span style={{ width: 12, height: 12, background: '#1d6f42' }} />{name}
      </div>
      <Row head cells={cols} widths={widths} at={at} />
      {rows.map((r, i) => <Row key={i} cells={r} widths={widths} at={at + hold(0.3) + i * stagger} />)}
    </div>
  )
}
