import { AbsoluteFill, Freeze } from 'remotion'
import { LayoutGrid } from 'lucide-react'
import { Chip, Headline, OV, Wheel, Panel, PhoneShot, Pop, Shot, atRec, type BeatProps, type Part } from '../../src/parts'
import { hold, layout, sec, type } from '../../src/theme'

// Recording seconds (public/workspaces/events.json): swipes to Ops at 1.5 and Launch at 3.3, the overview from 5.1,
// the card added 10.4–12.0 and placed by 13.3. public/workspaces-phone: Finance until its swipe to Ops at 2.7.
const copy = {
  eyebrow: 'Workspaces',
  wheel: 'A workspace for',
  headline2: ['Live cards,', 'from any *app.*'],
  spaces: [{ name: 'Finance', t: 0 }, { name: 'Ops', t: 1.7 }, { name: 'Launch', t: 3.6 }],
  overview: { label: 'The overview', sub: 'every window, every workspace', t: 5.2 },
  card: { title: 'Open incidents · from Incidents', t: 12.1 },
  phone: { title: 'Finance · on the desktop', headline: ['And on your', '*phone.*'] },
  // The voice-over (vo.txt), phrase by phrase, on the picture it names.
  say: { spaces: 'A workspace for each job,', cards: 'live cards from any app,', phone: 'and the same desktop on your phone.' },
}

// Finance, swiped to Ops and Launch; a glance at the overview; a live Open incidents card placed on Launch; then
// Finance's Refunds card on the desktop beside the same Finance workspace on the phone.
export default function workspaces({ recorded }: BeatProps): Part[] {
  const a = { from: 0.8, to: 6.4 }
  const b = { from: 10.0, to: 13.4 }
  const at = atRec(a.from), bt = atRec(b.from)
  const shot = { x: 640, y: 175, w: 1184 }
  return [
    {
      len: sec(a.to - a.from) + OV, enter: 'fade', exit: 'collapse', caption: true, keep: true, say: [{ at: 0, say: copy.say.spaces }],
      el: (
        <AbsoluteFill>
          {/* "A workspace / for" and a reel of the three, stopping on each as the desktop swipes to it. */}
          <Headline lines={['A workspace']} eyebrow={copy.eyebrow} x={layout.margin} y={110} w={520} size={type.sizes.sideHeadline * 0.8} at={hold(0.2)} />
          <Wheel headline="for" words={copy.spaces.map((x) => x.name)} stops={copy.spaces.map((x, i) => (i ? at(x.t) : hold(0.3)))} x={layout.margin} y={292} size={type.sizes.sideHeadline * 0.8} clip={[226, 312]} />
          <Shot id="workspaces" rec={recorded} {...a} box={shot} tilt={[2, -4]} tiltTo={[1, -2]} />
          <Pop at={at(copy.overview.t)} x={layout.margin} y={560} from={[1100, 300]}><Chip icon={<LayoutGrid size={24} />} label={copy.overview.label} sub={copy.overview.sub} size={22} /></Pop>
        </AbsoluteFill>
      ),
    },
    {
      len: sec(b.to - b.from) + OV, enter: 'collapse', exit: 'whip', caption: true, keep: true, say: [{ at: bt(10.4), say: copy.say.cards }],
      el: (
        <AbsoluteFill>
          <Headline lines={copy.headline2} x={layout.margin} y={110} w={520} size={type.sizes.sideHeadline * 0.8} at={hold(0.2)} />
          <Shot id="workspaces" rec={recorded} {...b} box={shot} tilt={[2, -4]} tiltTo={[1, -2]}
            cam={[{ t: b.from, zoom: 1.2, x: 0.5, y: 0.5 }, { t: 11.2, zoom: 1.5, x: 0.5, y: 0.45 }, { t: 12.0, zoom: 1.5, x: 0.3, y: 0.4 }]} />
          {/* The card as placed, lifted off the desktop 1.4x. */}
          <Panel src="workspaces" {...b} to={13.2} view={{ x: 484, y: 254, w: 480 }} box={{ x: layout.margin, y: 360, w: 680, h: 456 }} title={copy.card.title} at={bt(copy.card.t)} rise={[700, 0]} ring />
        </AbsoluteFill>
      ),
    },
    {
      len: sec(4.4), enter: 'whip', exit: 'zoom', caption: true, keep: sec(4.4), say: [{ at: hold(0.2), say: copy.say.phone }],
      el: (
        <AbsoluteFill>
          <Headline lines={copy.phone.headline} x={layout.margin} y={110} w={600} size={type.sizes.sideHeadline * 0.8} at={hold(0.2)} />
          {/* Finance's Refunds card on the desktop, lifted out 1.5x, beside the phone's own. */}
          <Panel src="workspaces" from={0.5} to={0.55} view={{ x: 8, y: 40, w: 482 }} box={{ x: layout.margin, y: 400, w: 720, h: 340 }} title={copy.phone.title} at={hold(0.3)} />
          <AbsoluteFill style={{ transform: 'translateX(280px) translateY(10px)' }}>
            {/* Held on Finance's first three refunds, as the desktop card lists them (its card moves on at 1.8s). */}
            <Freeze frame={sec(1.6)} active={(f) => f >= sec(1.6)}><PhoneShot id="workspaces-phone" scale={1.1} /></Freeze>
          </AbsoluteFill>
        </AbsoluteFill>
      ),
    },
  ]
}
