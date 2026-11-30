import { Lock } from 'lucide-react'
import { AbsoluteFill, Easing, Freeze, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion'
import { CursorTrack, type CursorWaypoint } from '../components/snap-cn/cursor-track'
import { ScreenRecording, cameraPoseAt, clampFocus, type CameraMove } from '../components/snap-cn/screen-recording'
import { PhoneFrame } from '../components/snap-cn/phone-frame'
import { PulsingBorder } from '../components/snap-cn/pulsing-border'
import { useFilmStyle, type FilmStyle } from '../style'
import type { Recorded } from '../film'
import { Redact, type Region } from './Redact'

// The shot: a whole recording as a floating window over the backdrop, at the footage's full resolution.
// With `url` it is a standalone page under its slim address bar.

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const

export type Box = { x: number; y: number; w: number }
// A camera move at `t` seconds of the recording: push to `zoom` on (x, y), 0–1 of the screen. `d` scales its length.
export type Cam = { t: number; zoom?: number; x?: number; y?: number; d?: number }

const clicksOf = (sec: FilmStyle['sec'], rec: Recorded | undefined, from: number, to: number) =>
  (rec?.events ?? []).filter((e) => e.x !== undefined && e.t >= from && e.t <= to)
    .map((e) => ({ at: sec(e.t - from), x: e.x! / rec!.size.width, y: e.y! / rec!.size.height }))

// The camera track for a shot: no move starts before the whole screen has been seen; a key at or before `from`
// is the pose the shot opens on (a shot continuing a recording already established).
const cameraOf = ({ motion, sec }: FilmStyle, cam: Cam[], from: number): CameraMove[] =>
  cam.map((c) => c.t <= from
    ? { at: 0, duration: 0, zoom: c.zoom, x: c.x, y: c.y }
    : { at: Math.max(motion.OV + motion.establish, sec(c.t - from)), duration: Math.round(motion.cameraMove * (c.d ?? 1)), zoom: c.zoom, x: c.x, y: c.y })

// A page's own address, in a bar as slim as the theme says: the host in ink, the path muted.
export const AddressBar = ({ url, w }: { url: string; w: number }) => {
  const { chrome, color, font } = useFilmStyle()
  const h = Math.round(w * chrome.bar)
  const size = h * chrome.barText
  const [host, ...path] = url.split('/')
  return (
    <div style={{ height: h, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: size * 0.6, background: color.paper, borderBottom: `1px solid ${color.line}`, fontFamily: font.mono, fontSize: size, color: color.muted }}>
      <Lock size={size} color={color.accent} strokeWidth={2.4} />
      <span><span style={{ color: color.ink, fontWeight: 600 }}>{host}</span>{path.length ? `/${path.join('/')}` : ''}</span>
    </div>
  )
}

export type ShotProps = {
  id: string; rec?: Recorded; from: number; to: number
  holdSeconds?: number // tempo-scaled seconds after the clip, as passed to style.shotLen
  box: Box; tilt?: [number, number]; tiltTo?: [number, number]
  cam?: Cam[]; cursor?: boolean; glow?: [number, number]; enter?: number; url?: string
  redact?: Region[] // rectangles of the recording to cover or blur, in its CSS px
  park?: { t: number; x: number; y: number } // the cursor moves here at `t` (recording seconds), off what a click revealed
}

export const Shot = ({ id, rec, from, to, holdSeconds, box, tilt = [0, 0], tiltTo, cam = [], cursor = true, glow, enter = 0, url, park, redact }: ShotProps) => {
  const style = useFilmStyle()
  const { color, chrome, hold, layout, motion, radius, sec, shadow, mode } = style
  const f = useCurrentFrame()
  const { fps } = useVideoConfig()
  const run = sec(to - from)
  const len = style.shotLen(from, to, holdSeconds)
  if (holdSeconds !== undefined && f >= len) return null
  const lastFrame = Math.max(0, run - 1)
  const sourceFrame = Math.min(f, lastFrame)
  const moves = cameraOf(style, cam, from)
  const clicks = clicksOf(sec, rec, from, to)
  const pose = cameraPoseAt(sourceFrame, moves)
  const zoom = pose.zoom
  const tx = (0.5 - clampFocus(pose.x, zoom) * zoom) * 100
  const ty = (0.5 - clampFocus(pose.y, zoom) * zoom) * 100
  const path: CursorWaypoint[] = clicks.length
    ? [{ at: 0, x: 0.62, y: 1.05 }, ...clicks.map((c) => ({ at: Math.max(1, c.at - hold(0.5)), x: c.x, y: c.y, duration: hold(0.45), click: true })),
      ...(park ? [{ at: sec(park.t - from), x: park.x, y: park.y, duration: hold(0.45) }] : [])]
    : []

  const arrive = spring({ frame: f - enter, fps, config: motion.spring })
  const drift = interpolate(f, [0, Math.max(1, len)], [0, 1], { ...clamp, easing: Easing.inOut(Easing.sin) })
  const [rx, ry] = tiltTo ? [tilt[0] + (tiltTo[0] - tilt[0]) * drift, tilt[1] + (tiltTo[1] - tilt[1]) * drift] : tilt
  const srcW = rec?.size.width ?? layout.W
  const srcH = rec?.size.height ?? layout.H
  const k = box.w / srcW
  const bar = url ? Math.round(box.w * chrome.bar) : 0
  const h = box.w * (srcH / srcW)
  const bob = Math.sin(f / 50) * motion.bob
  const g = glow ? [sec(glow[0] - from), sec(glow[1] - from)] : null
  const glowOn = g ? interpolate(f, [g[0], g[0] + 20, g[1] - 6, g[1] + 14], [0, 1, 1, 0], clamp) : 0

  return (
    <AbsoluteFill style={{ perspective: 2600 }}>
      <div style={{
        position: 'absolute', left: box.x, top: box.y, width: box.w, height: h + bar, borderRadius: radius.window, overflow: 'hidden', background: color.surface,
        transform: `translateY(${(1 - arrive) * 80 + bob}px) scale(${0.94 + 0.06 * arrive}) rotateX(${rx}deg) rotateY(${ry}deg)`, opacity: Math.min(1, arrive * 1.6),
        boxShadow: shadow.window,
      }}>
        {url && <AddressBar url={url} w={box.w} />}
        <div style={{ position: 'relative', width: box.w, height: h, overflow: 'hidden' }}>
          <div style={{ position: 'absolute', left: 0, top: 0, width: srcW, height: srcH, transform: `scale(${k})`, transformOrigin: '0 0' }}>
            <Freeze frame={lastFrame} active={(fr) => fr >= lastFrame}>
              <ScreenRecording src={staticFile(`${id}/footage.mp4`)} camera={moves} trimBefore={sec(from)} fit="contain" backdropColor={color.paper} radius={0} entrance="none" />
            </Freeze>
            {redact && (
              <div style={{ position: 'absolute', inset: 0, transformOrigin: '0 0', transform: `translate(${tx}%, ${ty}%) scale(${zoom})` }}>
                <Redact regions={redact} t={from + sourceFrame / fps} color={color.ink} />
              </div>
            )}
            {cursor && path.length > 0 && (
              <div style={{ position: 'absolute', inset: 0, transformOrigin: '0 0', transform: `translate(${tx}%, ${ty}%) scale(${zoom})` }}>
                <CursorTrack path={path} mode={mode} size={46} />
              </div>
            )}
          </div>
        </div>
        {/* While it works: snapcn's pulsing border, in the accent. */}
        {g && <div style={{ position: 'absolute', inset: 0, opacity: glowOn, pointerEvents: 'none' }}><PulsingBorder width={box.w} height={h + bar} fit="cover" scale={1} colors={[color.accent, color.primary]} roundness={0.01} thickness={0.012} intensity={0.12} bloom={0.06} speed={1} margin={0} /></div>}
      </div>
    </AbsoluteFill>
  )
}

// A recording in a phone: the phone form, whole, inside the device.
export const PhoneShot = ({ id, from = 0, scale = 1, cam = [] }: { id: string; from?: number; scale?: number; cam?: Cam[] }) => {
  const style = useFilmStyle()
  const { color, sec, shadow } = style
  return (
    <PhoneFrame variant="flat" entrance="rise" scale={scale} floatLoop bezelColor={color.ink} screenColor={color.paper} radius={44} shadow={shadow.window}>
      <ScreenRecording src={staticFile(`${id}/footage.mp4`)} trimBefore={sec(from)} camera={cameraOf(style, cam, from)} fit="contain" backdropColor={color.paper} entrance="none" />
    </PhoneFrame>
  )
}
