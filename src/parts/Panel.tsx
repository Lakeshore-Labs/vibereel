import type { ReactNode } from 'react'
import { PulsingBorder } from '../components/snap-cn/pulsing-border'
import { Video } from '@remotion/media'
import { Freeze, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion'
import { useFilmStyle, type FilmStyle } from '../style'
import { Redact, type Region } from './Redact'

// A panel: one region of a recording (or a still) lifted out of the screen and floated as a card, sharp at the
// footage's full resolution. `view` is the region, in the recording's CSS px (1920x1080); a list of views is a
// camera that glides from one region to the next at each view's `t` (recording seconds). The video runs in step
// with the part, so several panels cut from one recording stay in sync with each other and with its shot.

export type View = { t?: number; x: number; y: number; w: number }
export type PanelProps = {
  src: string // a recording's id (public/<id>/footage.mp4), or a still's path under public/
  view: View | View[]
  box: { x: number; y: number; w: number; h: number }
  from?: number; to?: number // the stretch of the recording; it freezes on `to`
  size?: { width: number; height: number } // the coordinate space of `view`
  at?: number; out?: number // frames: the card arrives, and leaves
  rise?: [number, number] // where it springs from, relative to its box
  title?: ReactNode // a mono label over the card
  ring?: boolean // an accent ring: this is the thing to look at
  pulse?: boolean // snapcn's pulsing border instead: it is waiting on you
  tilt?: [number, number]
  redact?: Region[] // rectangles of the recording to cover or blur, in the same px as `view`
}

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
const isStill = (s: string) => /\.(png|jpe?g|webp)$/i.test(s)

// Where the camera is at frame `f`: each view eases in over one camera move, starting at its `t`.
const viewAt = ({ motion, sec }: FilmStyle, views: View[], f: number, from: number): View => {
  let v = views[0]
  for (const n of views.slice(1)) {
    const start = sec((n.t ?? 0) - from)
    const q = motion.camEase(interpolate(f, [start, start + motion.cameraMove], [0, 1], clamp))
    if (q <= 0) break
    v = { x: v.x + (n.x - v.x) * q, y: v.y + (n.y - v.y) * q, w: v.w + (n.w - v.w) * q }
  }
  return v
}

export const Panel = ({ src, view, box, from = 0, to, size: sourceSize, at = 0, out, rise = [0, 60], title, ring, pulse, tilt = [0, 0], redact }: PanelProps) => {
  const style = useFilmStyle()
  const { color, font, hold, layout, motion, radius, sec, shadow, type } = style
  const size = sourceSize ?? { width: layout.W, height: layout.H }
  const f = useCurrentFrame()
  const { fps } = useVideoConfig()
  if (f < at) return null
  const s = spring({ frame: f - at, fps, config: motion.spring })
  const gone = out ? interpolate(f, [out, out + hold(0.35)], [0, 1], clamp) : 0
  const v = viewAt(style, Array.isArray(view) ? view : [view], f, from)
  const k = box.w / v.w
  const media = { position: 'absolute' as const, left: -v.x * k, top: -v.y * k, width: size.width * k, height: size.height * k, maxWidth: 'none' }
  const run = to === undefined ? Infinity : sec(to - from)
  const bob = Math.sin((f - at) / 46) * motion.bob * 0.6
  const label = type.sizes.eyebrow * 0.8
  return (
    <div style={{
      position: 'absolute', left: box.x, top: box.y - (title ? label * 2.2 : 0), width: box.w,
      transform: `perspective(2400px) translate(${(1 - s) * rise[0]}px, ${(1 - s) * rise[1] + bob}px) scale(${(0.92 + 0.08 * s) * (1 - 0.1 * gone)}) rotateX(${tilt[0]}deg) rotateY(${tilt[1]}deg)`,
      opacity: Math.min(1, s * 1.8) * (1 - gone),
    }}>
      {title && <div style={{ ...type.mono, fontSize: label, color: color.ink, height: label * 2.2, display: 'flex', alignItems: 'center', gap: label * 0.6, width: 'fit-content', padding: `0 ${label * 0.5}px 0 0`, background: color.paper }}>
        <span style={{ width: label * 0.5, height: label * 0.5, background: color.accent, borderRadius: radius.bullet }} />{title}
      </div>}
      <div style={{ position: 'relative', width: box.w, height: box.h, overflow: 'hidden', borderRadius: radius.window, background: color.surface, boxShadow: shadow.window, outline: ring ? `3px solid ${color.accent}` : undefined, outlineOffset: 4, fontFamily: font.display }}>
        {isStill(src)
          ? <Img src={staticFile(src)} style={media} />
          : <Freeze frame={Number.isFinite(run) ? run : 0} active={(fr) => fr >= run}><Video src={staticFile(`${src}/footage.mp4`)} trimBefore={sec(from)} muted style={media} /></Freeze>}
        {redact && <div style={{ position: 'absolute', left: media.left, top: media.top, width: size.width, height: size.height, transform: `scale(${k})`, transformOrigin: '0 0' }}>
          <Redact regions={redact} t={from + Math.min(f, run) / fps} color={color.ink} />
        </div>}
        {pulse && <PulsingBorder width={box.w} height={box.h} fit="cover" scale={1} colors={[color.accent, color.primary]} roundness={0.01} thickness={0.02} intensity={0.14} bloom={0.06} speed={1} margin={0} />}
      </div>
    </div>
  )
}
