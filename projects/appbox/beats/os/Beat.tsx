import { AbsoluteFill, Sequence, staticFile } from 'remotion'
import { CardRail } from '@lakeshore-labs/video-vibe/components/card-rail'
import { MonitorSmartphone } from 'lucide-react'
import { Chip, Headline, Inset, Panel, PhoneShot, Pop, Shot, shotLen, type BeatProps, type Part } from '../../src/parts'
import { clear, color, font, hold, layout, sec, type } from '../../src/theme'
import { datasets } from '../../data'

const d = datasets.meridian
const title = (name: string) => d.applications.apps.find((a) => a.name === name)?.title ?? 'Expenses'

const copy = {
  eyebrow: '01 · Your OS',
  headline: ['Every app.', 'One desktop.', 'Your *OS.*'],
  live: 'Live on the desktop',
  devices: { label: 'Same workspace', sub: 'desktop · phone' },
  desktop: `os.${d.org.domain}`,
  phone: 'In your pocket',
  // The six apps flicked past on a rail, before the desktop they live on.
  rail: { heading: 'Every app', apps: [['refunds-app', 'refunds'], ['incidents', 'incidents'], ['dunning', 'dunning'], ['hiring', 'hiring'], ['catalog', 'book-catalog'], ['expenses', 'expenses']] },
  // The voice-over (vo.txt), phrase by phrase, on the picture it names.
  say: { desktop: `This is ${d.org.name}'s operating system: every app its team works in,`, phone: 'on one desktop.' },
}

// The desktop, whole, its live Stripe card lifted out (a copy, in step with the desktop); Incidents and Hiring
// open. Then Incidents on the desktop and on the phone.
export default function os({ recs }: BeatProps): Part[] {
  const s = { from: 0, to: 6.6 }
  const phone = { from: 1.2, to: 7.4 }
  return [
    {
      // Holds until Hiring has opened (5.5s).
      len: shotLen(s.from, s.to), enter: 'fade', exit: 'collapse', caption: true, say: copy.say.desktop, keep: sec(6.4),
      el: (
        <AbsoluteFill>
          <Headline lines={copy.headline} eyebrow={copy.eyebrow} x={layout.margin} y={110} w={560} size={type.sizes.sideHeadline} at={hold(0.2)} />
          <Sequence durationInFrames={hold(1.5)} layout="none">
            <div style={{ position: 'absolute', left: 680, top: 230, width: 1144, height: 644, overflow: 'hidden' }}>
              <Inset x={0} y={0} scale={1144 / layout.W}>
                <CardRail cards={copy.rail.apps.map(([still, app]) => ({ image: staticFile(`apps/${still}.png`), title: title(app), note: d.applications.apps.find((a) => a.name === app)?.purpose ?? 'Receipts, reports, approvals', tag: `${app.replace('book-', '')}.${d.org.domain}` }))} heading="" offset={180} flicks={2} every={hold(0.45)} backdrop={`${color.paper}|${color.paper}`} theme={clear} fontFamily={font.display} />
              </Inset>
            </div>
          </Sequence>
          <Shot id="os" rec={recs.os} {...s} box={{ x: 680, y: 230, w: 1144 }} tilt={[4, -8]} tiltTo={[2, -3]} enter={hold(1.3)} />
          {/* The Stripe card: its left of the desktop stays clear of every window, so the copy runs live, in step. */}
          <Panel src="os" from={s.from} view={{ x: 16, y: 48, w: 294 }} box={{ x: layout.margin, y: 490, w: 330, h: 345 }} title={copy.live} at={hold(1.0)} rise={[500, 0]} />
        </AbsoluteFill>
      ),
    },
    {
      // Holds until Incidents has opened on the phone (2.3s) and been seen.
      len: sec(phone.to - phone.from), enter: 'collapse', exit: 'whip', caption: true, say: copy.say.phone, keep: sec(3.4),
      el: (
        <AbsoluteFill>
          <Panel src="os" from={4.2} to={4.3} view={{ x: 312, y: 48, w: 1178 }} box={{ x: layout.margin, y: 214, w: 880, h: 612 }} title={copy.desktop} at={hold(0.2)} />
          <AbsoluteFill style={{ transform: 'translateX(560px) translateY(20px)' }}>
            <PhoneShot id="phone" from={phone.from} scale={1.15} />
          </AbsoluteFill>
          <Pop at={hold(1.0)} x={layout.margin} y={layout.margin} from={[600, 300]}>
            <Chip icon={<MonitorSmartphone size={26} />} label={copy.devices.label} sub={copy.devices.sub} size={24} />
          </Pop>
        </AbsoluteFill>
      ),
    },
  ]
}
