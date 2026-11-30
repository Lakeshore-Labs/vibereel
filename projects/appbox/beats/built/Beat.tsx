import { AbsoluteFill } from 'remotion'
import { MonitorCheck } from 'lucide-react'
import { Chip, Headline, Inset, Panel, Pop, Shot, atRec, shotLen, type BeatProps, type Part } from '../../src/parts'
import { AgentSteps, type AgentStep } from '@lakeshore-labs/video-vibe/components/agent-steps'
import { color, font, hold, layout, sec, type } from '../../src/theme'
import { datasets } from '../../data'

const d = datasets.meridian

const copy = {
  eyebrow: '06 · Built',
  headline: ['Minutes', '*later.*'],
  parts: ['Its data,', 'its pages,', 'its *logic.*'],
  coder: `${d.org.domain}/assistant`,
  // In the built recording: Refunds lands on the desktop and in the dock (2.0s), then opens (3.7s).
  landed: { label: 'Refunds · live on every desktop', sub: '43 waiting for Finance', t: 2.0 },
  card: 'Its live card',
  // The Builder's work on Dana's request, as its log: each step running, then done.
  request: d.tray.chats[0].title,
  steps: d.tray.setupSteps.slice(1).map((x): AgentStep => ({ running: `${x.title.replace(/^Wrote/, 'Writing').replace(/^Built/, 'Building')}…`, done: `${x.title} · ${x.file}` })),
  result: `${d.tray.setupSteps.at(-1)!.title} · ${d.tray.setupSteps.at(-1)!.detail}`,
  // The voice-over (vo.txt), phrase by phrase, on the picture it names.
  say: { landed: 'Minutes later, Refunds was on the desktop of everyone who needs it:', parts: 'its data, its pages, its logic.' },
}

// Meridian's desktop, where Refunds lands for everyone and opens; then the Builder's work list behind it, ticking
// off its data, pages and logic (the ask recording, after the request).
export default function built({ recs }: BeatProps): Part[] {
  const a = { from: 0.6, to: 5.0 }
  const b = { from: 2.8, to: 6.2 }
  const at = atRec(a.from)
  const left = layout.margin
  return [
    {
      // Holds until Refunds has opened (3.7s).
      len: shotLen(a.from, a.to), enter: 'rise', exit: 'zoom', caption: true, settle: true, say: copy.say.landed, keep: sec(4.9 - a.from),
      el: (
        <AbsoluteFill>
          <Headline lines={copy.headline} eyebrow={copy.eyebrow} x={left} y={110} w={440} size={type.sizes.sideHeadline} at={hold(0.2)} />
          <Shot id="built" rec={recs.built} {...a} box={{ x: 560, y: 160, w: 1264 }} tilt={[3, -5]} tiltTo={[1, -2]} />
          <Pop at={at(copy.landed.t)} x={left} y={370} from={[900, 500]}>
            <Chip icon={<MonitorCheck size={24} />} accent label={copy.landed.label} sub={copy.landed.sub} size={22} />
          </Pop>
          {/* The landing: the new card, lifted out as it appears, 1.5x its size on the desktop. */}
          <Panel src="built" {...a} to={3.6} view={{ x: 175, y: 365, w: 465 }} box={{ x: left, y: 520, w: 460, h: 304 }} title={copy.card} at={at(copy.landed.t) + hold(0.3)} rise={[600, 0]} ring />
        </AbsoluteFill>
      ),
    },
    {
      // Holds until the list has ticked off (6.2s in the ask recording).
      len: sec(b.to - b.from) + hold(1.0), enter: 'zoom', exit: 'zoom', caption: true, say: [{ at: 0, say: copy.say.parts, caption: false }], keep: sec(b.to - b.from + 0.5),
      el: (
        <AbsoluteFill>
          <Headline lines={copy.parts} x={left} y={150} w={460} size={type.sizes.sideHeadline * 0.8} at={hold(0.2)} />
          {/* The Builder's work list as a log writing itself: data, pages and logic ticking off, then the build. */}
          <div style={{ position: 'absolute', left: 560, top: 0, width: layout.W - 560, height: layout.H, overflow: 'hidden', maskImage: 'linear-gradient(180deg, transparent 0, #000 140px)', WebkitMaskImage: 'linear-gradient(180deg, transparent 0, #000 140px)' }}>
            <Inset x={-560 - 60} y={-40} scale={1.4}>
              <AgentSteps query={copy.request} steps={copy.steps} result={copy.result} queryHold={0.5} stepHold={0.42} finalHold={0.3} accentColor={color.accent} fontFamily={font.display} paperColor="transparent" glowRadius={0} />
            </Inset>
          </div>
        </AbsoluteFill>
      ),
    },
  ]
}
