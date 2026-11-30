import { AbsoluteFill } from 'remotion'
import { CircleCheck, Coins } from 'lucide-react'
import { Chip, Count, Headline, Inset, Panel, Pop, Shot, Title, atRec, card, shotLen, type BeatProps, type Part } from '../../src/parts'
import { TextHighlight } from '@lakeshore-labs/video-vibe/components/text-highlight'
import { ChannelThread } from '@lakeshore-labs/video-vibe/components/channel-thread'
import { clear, color, font, hold, layout, titleHold, type } from '../../src/theme'
import { datasets } from '../../data'
import { record as onRecord } from '../../data/library'

const d = datasets.meridian
const { approver } = d.people
const calls = d.tray.calls.acme
const acmeRow = onRecord.rows.find((r) => r.id === 'acme')!
const acme = d.customers[0].name

const copy = {
  eyebrow: '10 · Trusted assistants',
  title: ['Assistants', 'you can *trust.*'],
  side: ['When a change', 'needs your say,', '*they ask.*'],
  url: `${d.org.domain}/assistant`,
  approve: { title: 'The approval, on the page', t: 2.9, say: 2.4, click: 3.53 },
  approved: { label: 'Approved by you', sub: `as ${approver.name} · refund pending` },
  // Three short lines: the thread neither wraps nor scrolls, so nothing is cut.
  thread: [
    { author: 'Refunds Desk', time: '10:01 AM', text: `$480, over the limit. Asked ${approver.name.split(' ')[0]}.` },
    { author: approver.name, time: '10:02 AM', text: 'Approved. Good customer.' },
    { author: 'Refunds Desk', time: '10:02 AM', text: `Refunded. ${acme.split(' ')[0]} is notified.` },
  ],
  // The Acme turn as the record has it, so this card and the On the record beat agree.
  record: { label: 'On the record', cost: acmeRow.cost, calls: acmeRow.models, rest: 'model calls · who, when, what' },
  promise: { before: 'Assistants act as you, ', highlight: 'never more.' },
  // The voice-over (vo.txt), phrase by phrase, on the picture it names.
  say: { title: 'Assistants act as you, never more.', ask: 'When a change needs your say, they ask.', record: 'Every call and its cost is on the record.' },
}

// The climax: the assistant works as Dana and stops to ask; the approval lifts off the page; Finance's thread
// and the bill land; the promise, highlighted.
export default function trusted({ recorded }: BeatProps): Part[] {
  const s = { from: 0, to: 7.1 }
  const at = atRec(s.from)
  const click = at(copy.approve.click)
  return [
    // Holds until its phrase has finished over it.
    { len: titleHold(...copy.title) + hold(0.8), enter: 'whip', exit: 'zoom', say: copy.say.title, el: <Title eyebrow={copy.eyebrow} lines={copy.title} /> },
    {
      len: shotLen(s.from, s.to), enter: 'zoom', exit: 'collapse', caption: true, say: [{ at: at(copy.approve.say), say: copy.say.ask, caption: false }],
      // Holds until the approval is clicked and "Approved by you" has landed.
      keep: click + hold(1.8),
      el: (
        <AbsoluteFill>
          <Shot id="trusted" rec={recorded} {...s} box={{ x: layout.margin, y: 200, w: 1080 }} tilt={[3, 5]} tiltTo={[1, 2]} glow={[0.2, copy.approve.click]} url={copy.url}
            cam={[{ t: 1.4, zoom: 1.3, x: 0.45, y: 0.5, d: 0.45 }, { t: 1.9, zoom: 1, d: 0.3 }]} />
          <Headline lines={copy.side} x={1254} y={170} w={570} size={type.sizes.sideHeadline * 0.7} at={hold(0.4)} />
          {/* The approval card itself, cut from the page: pending, then approved. */}
          <Panel src="trusted" {...s} view={{ x: 634, y: 584, w: 664 }} box={{ x: 1254, y: 520, w: 570, h: 320 }} title={copy.approve.title} at={at(copy.approve.t)} out={click + hold(0.6)} rise={[-500, 0]} pulse />
          <Pop at={click + hold(0.6)} x={1254} y={560} from={[1100, 700]}><Chip icon={<CircleCheck size={24} />} accent label={copy.approved.label} sub={copy.approved.sub} size={22} /></Pop>
        </AbsoluteFill>
      ),
    },
    {
      len: hold(4.6), enter: 'collapse', exit: 'fade', caption: true, say: copy.say.record,
      el: (
        <AbsoluteFill>
          {/* The thread without its empty margins, never scrolled: all three lines in view. */}
          <Inset x={layout.margin} y={200} scale={0.6} style={{ ...card, padding: 0, width: layout.W - 120, height: 1000, overflow: 'hidden' }}>
            <AbsoluteFill style={{ left: -290, top: -220, width: layout.W, height: layout.H }}>
              <ChannelThread messages={copy.thread} fontFamily={font.display} theme={clear} anchor={400} />
            </AbsoluteFill>
          </Inset>
          <Pop at={hold(0.8)} x={1340} y={330} from={[1100, 500]}>
            <div style={{ ...card, padding: '22px 26px', width: 440 }}>
              <div style={{ ...type.mono, fontSize: 16, display: 'flex', gap: 8, alignItems: 'center' }}><Coins size={18} color={color.accent} /> {copy.record.label}</div>
              <div style={{ ...type.title, fontSize: 80, marginTop: 8 }}>$<Count b={copy.record.cost} at={hold(1)} dur={hold(1)} fmt={(n) => n.toFixed(3)} /></div>
              <div style={{ ...type.mono, fontSize: 20, marginTop: 8, color: color.body }}><Count b={copy.record.calls} at={hold(1)} dur={hold(1)} /> {copy.record.rest}</div>
            </div>
          </Pop>
        </AbsoluteFill>
      ),
    },
    {
      len: titleHold(copy.promise.before, copy.promise.highlight) + hold(0.6), enter: 'zoom', exit: 'collapse',
      el: <TextHighlight before={copy.promise.before} highlight={copy.promise.highlight} preset="marker" accentColor={color.accent} baseColor={color.ink} highlightedTextColor={color.ink} fontFamily={font.display} fontSize={type.sizes.headline} fontWeight={800} startAt={hold(0.4)} theme={clear} />,
    },
  ]
}
