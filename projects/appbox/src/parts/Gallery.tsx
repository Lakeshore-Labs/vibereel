import { Img, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion'
import { color, hold, layout, motion, radius, shadow, type } from '../theme'

// A grid of real screens: each still (public/…) as a sharp card with its label under it, rising in on a
// stagger, or each at its own frame (`at` per item). `active` rings one. `view` crops every still to one region (in
// the still's 1920-wide CSS px), so the screen itself fills the card.

export type Tile = { src: string; label: string; sub?: string; at?: number }

export const Gallery = ({ items, x, y, w, cols, gap = 28, at = 0, stagger = hold(0.18), aspect = 16 / 9, active, view = { x: 0, y: 0, w: layout.W } }: {
  items: Tile[]; x: number; y: number; w: number; cols: number; gap?: number; at?: number; stagger?: number; aspect?: number; active?: number; view?: { x: number; y: number; w: number }
}) => {
  const f = useCurrentFrame()
  const { fps } = useVideoConfig()
  const tw = (w - gap * (cols - 1)) / cols
  const th = tw / aspect
  const k = tw / view.w
  const label = Math.max(14, Math.min(type.sizes.chipSub + 4, tw / 16))
  const rowH = th + label * 2.6 + gap * 0.5
  return (
    <div style={{ position: 'absolute', left: x, top: y, width: w }}>
      {items.map((it, i) => {
        const start = it.at ?? at + i * stagger
        if (f < start) return null
        const s = spring({ frame: f - start, fps, config: motion.spring })
        const on = active === i
        const r = Math.floor(i / cols), c = i % cols
        return (
          <div key={it.src} style={{ position: 'absolute', left: c * (tw + gap), top: r * rowH, width: tw, opacity: Math.min(1, s * 1.8), transform: `translateY(${(1 - s) * 70}px) scale(${0.9 + 0.1 * s})` }}>
            <div style={{ position: 'relative', width: tw, height: th, borderRadius: radius.window, overflow: 'hidden', background: color.surface, boxShadow: shadow.card, outline: on ? `3px solid ${color.accent}` : `1px solid ${color.line}`, outlineOffset: on ? 3 : 0 }}>
              <Img src={staticFile(it.src)} style={{ position: 'absolute', left: -view.x * k, top: -view.y * k, width: layout.W * k, maxWidth: 'none', display: 'block' }} />
            </div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: label * 0.6, marginTop: label * 0.7 }}>
              <span style={{ width: label * 0.5, height: label * 0.5, background: on ? color.accent : color.ink, borderRadius: radius.bullet, flexShrink: 0, alignSelf: 'center' }} />
              <span style={{ ...type.label, fontSize: label * 1.15 }}>{it.label}</span>
              {it.sub && <span style={{ ...type.mono, fontSize: label * 0.75 }}>{it.sub}</span>}
            </div>
          </div>
        )
      })}
    </div>
  )
}

