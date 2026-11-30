import type { ReactNode } from 'react'
import { Video } from '@remotion/media'
import { AbsoluteFill, Easing, Freeze, Img, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion'
import type { CursorWaypoint } from '../components/snap-cn/cursor-track'
import { Cursor } from './Cursor'
import { cameraPoseAt, clampFocus, type CameraMove } from '../components/snap-cn/screen-recording'
import { autoCamera } from '../auto-camera'
import { clipFrames, clipsOf, recordingTime, shotFrame, type Clip } from '../clips'
import type { Recorded } from '../film'
import { useFilmStyle } from '../style'
import { Redact } from './Redact'
import type { z } from 'zod'
import type { Mark, bleedSchema, liftSchema } from './schema'

// Full bleed: a recording filling the whole frame, under a camera. Everything is in the recording's coordinates
// (events.json `size`, divided by `scale`): the page rect, the camera's focus, covers and markers. The page fills
// the frame's width; below a page shorter than the frame, a flat `fill` continues it. Covers (Redact), markers and
// the click cursor sit inside the camera's transform, so they stay on their pixels as it moves. Times: `clips` and
// cover `from`/`to` are recording seconds; camera `at`/`duration` and marker `at`/`to` are frames of the part.

export type { Rect, BleedMove, Mark, Piece } from './schema'

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
const isStill = (s: string) => /\.(png|jpe?g|webp)$/i.test(s)
const fileOf = (src: string) => staticFile(isStill(src) ? src : `${src}/footage.mp4`)
const spaceOf = (rec: Recorded | undefined, scale: number, W: number, H: number) =>
  ({ w: (rec?.size.width ?? W) / scale, h: (rec?.size.height ?? H) / scale })

// The recording (or still) drawn at `space`'s size from recording second `from`. @remotion/media's Video extracts the
// exact frame with Mediabunny when rendering, and falls back to OffthreadVideo on an error, as its docs describe.
const Footage = ({ src, from, space }: { src: string; from: number; space: { w: number; h: number } }) => {
  const { sec } = useFilmStyle()
  const style = { position: 'absolute', left: 0, top: 0, width: space.w, height: space.h, maxWidth: 'none', display: 'block', objectFit: 'fill' } as const
  return isStill(src) ? <Img src={fileOf(src)} style={style} /> : <Video src={fileOf(src)} trimBefore={sec(from)} muted style={style} />
}

export const Marker = ({ mark, pad = 6 }: { mark: Mark; pad?: number }) => {
  const { color, hold } = useFilmStyle()
  const f = useCurrentFrame()
  const draw = interpolate(f, [mark.at, mark.at + hold(0.45)], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) })
  const out = mark.to === undefined ? 1 : interpolate(f, [mark.to, mark.to + hold(0.3)], [1, 0], clamp)
  if (draw <= 0 || out <= 0) return null
  return (
    <div style={{ position: 'absolute', left: mark.x - pad, top: mark.y - pad, width: mark.w + pad * 2, height: mark.h + pad * 2, opacity: out,
      clipPath: `inset(0 ${(1 - draw) * 100}% 0 0)`, background: `${color.accent}2e`, border: `2px solid ${color.accent}`, borderRadius: 6, boxSizing: 'border-box' }} />
  )
}

// The serializable props are bleedSchema's (see schema.ts for each field); `rec` is the recording's events.json and
// `children` more layers inside the camera, in recording coordinates.
export type BleedProps = z.infer<typeof bleedSchema> & { rec?: Recorded; children?: ReactNode }

export const Bleed = ({ src, rec, clips: given, from, to, page: pageRect, scale = 1, fill, camera = [], redact, marks = [], cursor = true, background = '#000', children }: BleedProps) => {
  const style = useFilmStyle()
  const { color, hold, layout: { W, H } } = style
  const f = useCurrentFrame()
  const { fps, width: cw, height: ch } = useVideoConfig()
  const clips = clipsOf(rec, given, from, to)
  const spans = clipFrames(clips, fps)
  const space = spaceOf(rec, scale, W, H)
  const page = pageRect ?? { x: 0, y: 0, ...space }
  const k = W / page.w
  // Recording coordinates → 0–1 of the frame, for the camera and the cursor.
  const fx = (x: number) => ((x - page.x) * k) / W
  const fy = (y: number) => ((y - page.y) * k) / H
  const track = camera === 'auto' ? autoCamera(rec ?? [], { fps, clips, page, scale, layout: { W, H } }) : camera
  const moves: CameraMove[] = track.map((m) => ({ at: m.at, duration: m.duration ?? style.motion.cameraMove, zoom: m.zoom, x: m.x === undefined ? undefined : fx(m.x), y: m.y === undefined ? undefined : fy(m.y) }))
  const pose = cameraPoseAt(f, moves)
  const tx = (0.5 - clampFocus(pose.x, pose.zoom) * pose.zoom) * 100
  const ty = (0.5 - clampFocus(pose.y, pose.zoom) * pose.zoom) * 100
  const t = recordingTime(clips, fps, f)
  const below = H / k - page.h
  const clicks = cursor ? (rec?.events ?? []).flatMap((e) => {
    if (e.x === undefined || e.y === undefined || e.type === 'mark') return []
    const x = e.x / scale, y = e.y / scale
    const at = shotFrame(clips, fps, e.t)
    return at === undefined || x < page.x || x > page.x + page.w || y < page.y || y > page.y + page.h ? [] : [{ at, x: fx(x), y: fy(y) }]
  }) : []
  const path: CursorWaypoint[] = clicks.length
    ? [{ at: 0, x: 0.62, y: 1.05 }, ...clicks.map((c) => ({ at: Math.max(1, c.at - hold(0.5)), x: c.x, y: c.y, duration: hold(0.45), click: true }))]
    : []
  return (
    <AbsoluteFill style={{ background, overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: 0, top: 0, width: W, height: H, transformOrigin: '0 0', transform: `translate(${tx}%, ${ty}%) scale(${pose.zoom})` }}>
        <div style={{ position: 'absolute', left: 0, top: 0, width: space.w, height: space.h, transformOrigin: '0 0', transform: `scale(${k}) translate(${-page.x}px, ${-page.y}px)` }}>
          <div style={{ position: 'absolute', left: page.x, top: page.y, width: page.w, height: page.h, overflow: 'hidden' }}>
            <div style={{ position: 'absolute', left: -page.x, top: -page.y, width: space.w, height: space.h }}>
              {spans.map((c, i) => {
                const last = i === spans.length - 1
                return (
                  <Sequence key={i} from={c.start} durationInFrames={last ? undefined : c.frames} layout="none">
                    <Freeze frame={c.frames - 1} active={(fr) => last && fr >= c.frames - 1}><Footage src={src} from={c.a} space={space} /></Freeze>
                  </Sequence>
                )
              })}
            </div>
          </div>
          {below > 0 && <div style={{ position: 'absolute', left: page.x, top: page.y + page.h, width: page.w, height: below + 1, background: fill ?? color.paper }} />}
          {redact && <Redact regions={redact} t={t} color={color.ink} />}
          {marks.map((m, i) => <Marker key={i} mark={m} />)}
          {children}
        </div>
        {/* CursorTrack places its path in the composition's px; draw it at that size and scale it to the frame. */}
        {path.length > 0 && (
          <div style={{ position: 'absolute', left: 0, top: 0, width: cw, height: ch, transformOrigin: '0 0', transform: `scale(${W / cw}, ${H / ch})` }}>
            <Cursor path={path} size={(46 * cw) / W} />
          </div>
        )}
      </div>
    </AbsoluteFill>
  )
}

// liftSchema's props, with a label that may be any node, and the recording for its size.
export type LiftProps = Omit<z.infer<typeof liftSchema>, 'label'> & { label?: ReactNode; rec?: Recorded }

// One or several regions of a recording's frame lifted out onto a labelled card: evidence for an end frame.
export const Lift = ({ src, t, pieces: given, box, rec, scale = 1, label, at = 0, ring = true, redact, rise = [0, 60], background }: LiftProps) => {
  const { color, font, layout: { W, H }, motion, radius, shadow } = useFilmStyle()
  const f = useCurrentFrame()
  const { fps } = useVideoConfig()
  if (f < at) return null
  const pieces = Array.isArray(given) ? given : [given]
  const space = spaceOf(rec, scale, W, H)
  const s = spring({ frame: f - at, fps, config: motion.spring })
  const pw = Math.max(...pieces.map((p) => (p.px ?? 0) + p.w)), ph = Math.max(...pieces.map((p) => (p.py ?? 0) + p.h))
  const k = box.w / pw
  const pad = pieces.length > 1 ? 18 : 0
  return (
    <div style={{ position: 'absolute', left: box.x, top: box.y, width: box.w + pad * 2, opacity: Math.min(1, s * 1.8),
      transform: `translate(${(1 - s) * rise[0]}px, ${(1 - s) * rise[1]}px) scale(${0.92 + 0.08 * s})` }}>
      {label && <div style={{ display: 'inline-block', fontFamily: font.display, fontWeight: 600, fontSize: 24, letterSpacing: '-0.01em', color: color.ink, background: color.paper,
        padding: '6px 16px', whiteSpace: 'nowrap', borderRadius: radius.window, marginBottom: 14, boxShadow: shadow.card }}>{label}</div>}
      <div style={{ position: 'relative', width: box.w + pad * 2, height: ph * k + pad * 2, overflow: 'hidden', borderRadius: radius.window, background: background ?? color.surface,
        boxShadow: shadow.window, outline: ring ? `3px solid ${color.accent}` : undefined, outlineOffset: 4 }}>
        <div style={{ position: 'absolute', left: pad, top: pad, width: pw, height: ph, transform: `scale(${k})`, transformOrigin: '0 0' }}>
          {pieces.map((p, i) => (
            <div key={i} style={{ position: 'absolute', left: p.px ?? 0, top: p.py ?? 0, width: p.w, height: p.h, overflow: 'hidden' }}>
              <div style={{ position: 'absolute', left: -p.x, top: -p.y, width: space.w, height: space.h }}>
                <Freeze frame={0}><Footage src={src} from={t} space={space} /></Freeze>
                {redact && <Redact regions={redact} t={t} color={color.ink} />}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

// The end-frame dim: the picture darkens from frame `at` over `frames`, under lifted cards.
export const EndDim = ({ at = 0, frames, opacity = 0.62, color = '#000' }: { at?: number; frames?: number; opacity?: number; color?: string }) => {
  const { hold } = useFilmStyle()
  const f = useCurrentFrame()
  const n = Math.max(1, frames ?? hold(0.5))
  return <AbsoluteFill style={{ background: color, opacity: interpolate(f, [at, at + n], [0, opacity], clamp), pointerEvents: 'none' }} />
}
