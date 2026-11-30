import { AbsoluteFill, Img, Sequence } from 'remotion'
import { CalendarCheck, CircleCheck, Hand, Sparkles } from 'lucide-react'
import { Logo, logoSrc } from '../../logos'
import { LogoAssemble } from '@lakeshore-labs/video-vibe/components/logo-assemble'
import { Chip, Headline, Inset, Pop, Shot, atRec, card, shotLen, type BeatProps, type Part } from '../../src/parts'
import { clear, color, font, hold, layout, sec, type } from '../../src/theme'
import { datasets } from '../../data'

const d = datasets.meridian

const copy = {
  eyebrow: 'Beyond software · Social',
  headline: ['Every channel,', '*one inbox.*'],
  week: ['A week of posts,', '*one yes.*'],
  studio: ['A line in,', '*a post out.*'],
  url: `${d.org.domain}/social`,
  channels: { names: ['Facebook', 'Instagram', 'LinkedIn', 'Google', 'Messenger'], sub: 'comments · messages\nreviews', inbox: 'One inbox', t: 0.5 },
  held: { label: 'Held for a person', sub: '1★ · reply drafted · rules checked', t: 2.0 },
  approved: { label: `Approved by ${d.people.approver.name.split(' ')[0]}`, sub: 'sent on Google · by a person', t: 4.6 },
  approveWeek: { label: '12 approved and scheduled', sub: 'nothing goes out until you do', t: 7.4 },
  line: { label: 'From a line to a post', sub: '“Announce faster refunds”', t: 10.7 },
  previews: { label: 'LinkedIn + Instagram', sub: 'built from your own photos', t: 15.1 },
  // The voice-over (vo.txt), phrase by phrase, on the picture it names.
  say: { too: 'Your channels too:', names: 'Facebook, Instagram, LinkedIn and your reviews.', draft: 'Assistants draft every reply;', approve: 'you approve what goes out.' },
}

// The inbox's mark: lucide's inbox in paper on the accent, as an image for the scene.
const inbox = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-6 -6 36 36"><rect x="-6" y="-6" width="36" height="36" fill="${color.accent}"/><g fill="none" stroke="${color.surface}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 12 16 12 14 15 10 15 8 12 2 12"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/></g></svg>`)}`

// The channels ride a ring and fold into one inbox (snapcn's logo-assemble).
const Channels = () => (
  <div style={{ ...card, padding: 0, width: 440, height: 440, overflow: 'hidden', position: 'relative' }}>
    <Inset x={220 - layout.W * 0.5 / 2} y={220 - layout.H * 0.5 / 2} scale={0.5}>
      <LogoAssemble logoSrc={inbox} brandName={copy.channels.inbox} middleText={copy.channels.sub} images={copy.channels.names.map((n) => logoSrc(n, color.ink))} count={10} mode="light" theme={clear} fontFamily={font.display} speed={1.6} />
    </Inset>
  </div>
)

// Meridian's social inbox: every channel triaged, the 1★ review held for a person with its drafted reply,
// approved; a post drafted from a one-line brief; then the week's calendar, approved in one go.
export default function social({ recorded }: BeatProps): Part[] {
  const a = { from: 0, to: 5.8 }
  const c = { from: 10.3, to: 16.6 }
  const b = { from: 5.8, to: 9.4 }
  const at = atRec(a.from), bt = atRec(b.from), ct = atRec(c.from)
  const right = { x: 600, y: 130, w: 1224 }
  const side = { x: layout.margin, w: 480, size: type.sizes.sideHeadline * 0.8 }
  return [
    {
      // Holds until the held reply is approved (4.5s).
      len: shotLen(a.from, a.to), enter: 'zoom', exit: 'whip', caption: true, keep: sec(a.to - a.from),
      say: [{ at: 0, say: copy.say.too }, { at: at(1.2), say: copy.say.names }],
      el: (
        <AbsoluteFill>
          <Headline lines={copy.headline} eyebrow={copy.eyebrow} x={side.x} y={110} w={side.w} size={side.size} at={hold(0.2)} />
          <Shot id="social" rec={recorded} {...a} box={right} tilt={[3, -5]} tiltTo={[1, -2]} url={copy.url}
            cam={[{ t: 1.8, zoom: 1.45, x: 0.72, y: 0.45 }]} />
          <Sequence from={at(copy.channels.t)} layout="none"><Pop at={0} out={at(copy.held.t - copy.channels.t) - hold(0.1)} x={side.x} y={380} from={[side.x, 620]}><Channels /></Pop></Sequence>
          <Pop at={at(copy.held.t)} x={side.x} y={420} from={[1500, 300]}><Chip icon={<Hand size={24} />} accent label={copy.held.label} sub={copy.held.sub} size={22} /></Pop>
          <Pop at={at(copy.approved.t)} x={side.x} y={540} from={[1300, 700]}><Chip icon={<CircleCheck size={24} />} label={copy.approved.label} sub={copy.approved.sub} size={22} /></Pop>
        </AbsoluteFill>
      ),
    },
    {
      // Opens tight on the brief; holds until both previews are in (15.1s), the cursor parked off them.
      len: shotLen(c.from, c.to), enter: 'whip', exit: 'collapse', caption: true, keep: sec(c.to - c.from), say: [{ at: ct(copy.line.t), say: copy.say.draft }],
      el: (
        <AbsoluteFill>
          <Headline lines={copy.studio} x={side.x} y={130} w={side.w} size={side.size} at={hold(0.2)} />
          <Shot id="social" rec={recorded} {...c} box={right} tilt={[3, -5]} tiltTo={[1, -2]} url={`${copy.url}/studio`}
            park={{ t: 13.0, x: 0.2, y: 0.9 }} cam={[{ t: c.from, zoom: 1.8, x: 0.28, y: 0.24 }, { t: 13.2, zoom: 1.5, x: 0.55, y: 0.5 }]} />
          <Pop at={ct(copy.line.t)} x={side.x} y={420} from={[-500, 420]}><Chip icon={<Sparkles size={24} />} accent label={copy.line.label} sub={copy.line.sub} size={22} /></Pop>
          <Pop at={ct(copy.previews.t)} x={side.x} y={540} from={[-500, 540]}>
            <Chip icon={<span style={{ display: 'flex', gap: 4 }}><Logo name="LinkedIn" size={20} img={Img} /><Logo name="Instagram" size={20} img={Img} /></span>} label={copy.previews.label} sub={copy.previews.sub} size={22} />
          </Pop>
        </AbsoluteFill>
      ),
    },
    {
      // Ends on the push into the week's Approve control, the calendar's header whole.
      len: shotLen(b.from, b.to), enter: 'collapse', exit: 'zoom', caption: true, keep: sec(b.to - b.from), say: copy.say.approve,
      el: (
        <AbsoluteFill>
          <Shot id="social" rec={recorded} {...b} box={{ x: layout.margin, y: 120, w: 1100 }} tilt={[3, 5]} tiltTo={[1, 2]} url={`${copy.url}/calendar`}
            cam={[{ t: 7.6, zoom: 1.7, x: 0.85, y: 0.1 }]} />
          <Headline lines={copy.week} x={1310} y={170} w={540} size={type.sizes.sideHeadline * 0.7} at={hold(0.3)} />
          <Pop at={bt(copy.approveWeek.t)} x={1310} y={430} from={[1100, 260]}><Chip icon={<CalendarCheck size={24} />} accent label={copy.approveWeek.label} sub={copy.approveWeek.sub} size={22} /></Pop>
        </AbsoluteFill>
      ),
    },
  ]
}
