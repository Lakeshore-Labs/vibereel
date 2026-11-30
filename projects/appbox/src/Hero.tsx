import { AbsoluteFill, Easing, OffthreadVideo, Sequence, interpolate, staticFile, useCurrentFrame } from 'remotion'
import fernhill from '../brands/fernhill.json'
import juniper from '../brands/juniper.json'
import larkspur from '../brands/larkspur.json'
import tidewell from '../brands/tidewell.json'
import { Mark } from '../host/src/marks'
import { FPS, FontGate } from './Scene'

// The site's hero loop: one desktop, a new organization about every three seconds, each in its own shell, signed with
// its logo and name; no words of its own. Each moment is a stretch of public/hero/footage.mp4 (beats/hero/record.mjs),
// `after` seconds from its mark, on screen alone for `step` seconds; its camera `cam` brings the footage's point (x, y)
// to the middle at zoom z, `t` seconds into the moment, eased between. The next brand wipes in over the last, and the
// first wipes in over the fourth, so the loop has no seam.
type Cam = { t: number; z: number; x: number; y: number }
const moments: { id: string; brand: typeof larkspur; mark: string; after: number; step: number; cam: Cam[]; top?: boolean }[] = [
  // the Scheduling Desk asks before an after-hours MRI; approved
  { id: 'larkspur', brand: larkspur, mark: 'assistant', after: 1.5, step: 2.7, cam: [{ t: 0, z: 1.02, x: 0.5, y: 0.55 }, { t: 3.3, z: 1.12, x: 0.5, y: 0.55 }] },
  // the request, pushed in to read; then the desktop, where Outages lands
  { id: 'tidewell', brand: tidewell, mark: 'app', after: 0.6, step: 3.9, cam: [{ t: 0, z: 2.7, x: 0.505, y: 0.22 }, { t: 2.4, z: 2.7, x: 0.505, y: 0.22 }, { t: 2.95, z: 1, x: 0.5, y: 0.5 }, { t: 4.5, z: 1.05, x: 0.52, y: 0.52 }] },
  // the roles on Orders, the page pushed in on them; signed top right, clear of the matrix
  { id: 'fernhill', brand: fernhill, mark: 'organization', after: 1.78, step: 2.7, top: true, cam: [{ t: 0, z: 1, x: 0.5, y: 0.5 }, { t: 0.9, z: 1.12, x: 0.46, y: 0.553 }, { t: 3.3, z: 1.15, x: 0.46, y: 0.565 }] },
  // its own sign-in
  { id: 'juniper', brand: juniper, mark: 'signin', after: 0.4, step: 2.7, cam: [{ t: 0, z: 1, x: 0.5, y: 0.5 }, { t: 3.3, z: 1.03, x: 0.5, y: 0.5 }] },
]
const steps = moments.map((m) => Math.round(m.step * FPS))
const at = steps.map((_, i) => steps.slice(0, i).reduce((n, x) => n + x, 0))
const wipe = Math.round(0.6 * FPS)
const fadeCard = Math.round(0.25 * FPS)
export const heroLength = steps.reduce((n, x) => n + x, 0)

const camAt = (cam: Cam[], s: number) => {
  const k = Math.max(0, cam.filter((c) => c.t <= s).length - 1)
  const a = cam[k], b = cam[Math.min(k + 1, cam.length - 1)]
  const q = b === a ? 0 : Easing.inOut(Easing.sin)(Math.min(1, (s - a.t) / (b.t - a.t)))
  return { z: a.z + (b.z - a.z) * q, x: a.x + (b.x - a.x) * q, y: a.y + (b.y - a.y) * q }
}

const Moment = ({ m, from, len }: { m: (typeof moments)[number]; from: number; len: number }) => {
  const f = useCurrentFrame()
  const { z, x, y } = camAt(m.cam, f / FPS)
  // The wipe: from the right edge, eased, its edge a line of the incoming brand's colour.
  const w = interpolate(f, [0, wipe], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic) })
  const edge = (1 - w) * 100
  // The signature arrives once the wipe has passed and leaves before the next one begins: never cut by a wipe.
  const card = interpolate(f, [wipe, wipe + fadeCard, len - wipe - fadeCard, len - wipe], [0, 1, 1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ clipPath: `inset(0 0 0 ${edge}%)` }}>
        <AbsoluteFill style={{ transform: `translate(${(0.5 - x * z) * 100}%, ${(0.5 - y * z) * 100}%) scale(${z})`, transformOrigin: '0 0' }}>
          <OffthreadVideo src={staticFile('hero/footage.mp4')} trimBefore={Math.round(from * FPS)} muted style={{ width: '100%', height: '100%' }} />
        </AbsoluteFill>
        {w < 1 && <div style={{ position: 'absolute', top: 0, bottom: 0, left: `${edge}%`, width: 10, background: m.brand.palette.primary }} />}
      </AbsoluteFill>
      {card > 0 && <Lockup m={m} o={card} />}
    </AbsoluteFill>
  )
}

// The organization's signature, bottom right (or top right), clear of each moment's work: its logo, its name in its face, its domain.
const Lockup = ({ m, o }: { m: (typeof moments)[number]; o: number }) => (
  <div style={{ position: 'absolute', right: 40, ...(m.top ? { top: 60 } : { bottom: 100 }), opacity: o, transform: `translateY(${(1 - o) * 16}px)`, display: 'flex', alignItems: 'center', gap: 22, padding: '20px 30px 20px 20px', borderRadius: 20, background: m.brand.palette.surface, boxShadow: '0 24px 60px -18px rgba(0,0,0,.45)' }}>
    <Mark id={m.id} b={m.brand} size={84} />
    <div>
      <div style={{ fontFamily: m.brand.font, fontWeight: 800, fontSize: 44, lineHeight: 1.05, letterSpacing: '-0.02em', color: m.brand.palette.text }}>{m.brand.name}</div>
      <div style={{ fontFamily: m.brand.mono, fontSize: 20, marginTop: 6, color: m.brand.palette.primary }}>{m.brand.domain}</div>
    </div>
  </div>
)

// The recording's marks, by name, in its seconds (public/hero/events.json); none without the recording.
export type HeroProps = { marks: Record<string, number> }
export const heroMarks = (rec: { events: { t: number; name: string }[] } | null): HeroProps =>
  ({ marks: Object.fromEntries((rec?.events ?? []).map((e) => [e.name, e.t])) })

export const Hero = ({ marks }: HeroProps) => {
  const from = moments.map((m) => (marks[m.mark] ?? 0) + m.after)
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      <FontGate faces={moments.flatMap((m) => [[m.brand.font, ['800']], [m.brand.mono, ['400']]] as [string, string[]][])}>
      {moments.map((m, i) => <Sequence key={i} from={at[i] - wipe} durationInFrames={steps[i] + wipe}><Moment m={m} from={from[i]} len={steps[i] + wipe} /></Sequence>)}
      <Sequence from={heroLength - wipe} durationInFrames={wipe}><Moment m={moments[0]} from={from[0]} len={steps[0] + wipe} /></Sequence>
      </FontGate>
    </AbsoluteFill>
  )
}
