import { icons } from 'lucide-react'
import { interpolate, useCurrentFrame } from 'remotion'
import { color, font, hold, radius, shadow, type } from '../theme'

// An organization's apps as one card: its name and address, each app's own icon tile, and the operations it
// exposes; an operation lights up from its frame in `lit`.

export type HubApp = { title: string; icon: string; from: string; to: string }

export const AppHub = ({ title, sub, apps, ops, lit = {}, w = 560 }: { title: string; sub: string; apps: HubApp[]; ops: string[]; lit?: Record<string, number>; w?: number }) => {
  const f = useCurrentFrame()
  const tile = (w - 48 - 2 * 16) / 3
  return (
    <div style={{ width: w, background: color.surface, border: `1px solid ${color.line}`, borderRadius: radius.window, boxShadow: shadow.window, padding: 24, fontFamily: font.display }}>
      <div style={{ ...type.label, fontSize: 30 }}>{title}</div>
      <div style={{ ...type.mono, fontSize: 14, marginTop: 6, textTransform: 'none', letterSpacing: '0.04em' }}>{sub}</div>
      <div style={{ display: 'grid', gridTemplateColumns: `repeat(3, ${tile}px)`, gap: 16, marginTop: 20 }}>
        {apps.map((a) => {
          const Icon = icons[a.icon as keyof typeof icons]
          return (
            <div key={a.title} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ width: 40, height: 40, borderRadius: 10, background: `linear-gradient(135deg, ${a.from}, ${a.to})`, display: 'grid', placeItems: 'center', flexShrink: 0 }}>
                {Icon && <Icon size={22} color={color.surface} />}
              </span>
              <span style={{ ...type.label, fontSize: 17, whiteSpace: 'nowrap' }}>{a.title}</span>
            </div>
          )
        })}
      </div>
      <div style={{ ...type.mono, fontSize: 13, marginTop: 22 }}>Operations</div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
        {ops.map((o) => {
          const on = lit[o] === undefined ? 0 : interpolate(f, [lit[o], lit[o] + hold(0.3)], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
          return (
            <span key={o} style={{ fontFamily: font.mono, fontSize: 15, padding: '6px 10px', borderRadius: radius.chip, border: `1px solid ${on ? color.accent : color.line}`, background: on ? color.accent : color.paper, color: on ? color.onAccent : color.ink, transform: `scale(${1 + 0.08 * on * (1 - on) * 4})` }}>{o}</span>
          )
        })}
      </div>
    </div>
  )
}
