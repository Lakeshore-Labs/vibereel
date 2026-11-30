import { AbsoluteFill } from 'remotion'
import { Headline, Panel, type BeatProps, type Part } from '../../src/parts'
import { layout, sec, type } from '../../src/theme'

const copy = {
  headline: ['Assistants', 'you can *trust.*'],
  // In the hero recording (beats/hero): Larkspur's Scheduling Desk, acting as Hannah, asks before booking (2.8s),
  // held on the ask (2.95s); approved (shown at 4.5s). `t`: seconds into the part.
  acting: { title: 'Acts as you', t: 0.2 },
  approve: { title: 'Asks for your approval', t: 0.4, ask: 2.95, approved: 4.5, done: 2.7 },
  record: { title: 'On the record: every call, its cost', t: 3.2 },
  // The voice-over (vo.txt), phrase by phrase, on the picture it names; the headline and the cards' titles say it,
  // so none is captioned.
  say: { trust: 'Assistants you can trust:', acting: 'they act as you,', approve: 'ask for your approval,', record: 'and every call is on the record.' },
}

// The teaser's trust: three pieces of Larkspur's assistant page, lifted out one by one: who it acts as, the
// approval it asks for, the record of its calls.
export default function trust(_: BeatProps): Part[] {
  const s = { from: 2.2, to: 4.4 }
  const at = (t: number) => sec(t)
  const approval = { x: 760, y: 150, w: 1064, h: 475 }
  return [
    {
      len: sec(5.8), enter: 'cut', exit: 'cut', keep: sec(5.8),
      say: [{ at: 0, say: copy.say.trust, caption: false }, { at: at(copy.acting.t), say: copy.say.acting, caption: false }, { at: at(0.8), say: copy.say.approve, caption: false }, { at: at(copy.record.t), say: copy.say.record, caption: false }],
      el: (
        <AbsoluteFill>
          <Headline lines={copy.headline} x={layout.margin} y={110} w={640} size={type.sizes.sideHeadline} at={0} />
          {/* Acting as Hannah: the card on the record's side. */}
          <Panel src="hero" {...s} view={{ x: 1500, y: 182, w: 280 }} box={{ x: layout.margin, y: 470, w: 560, h: 290 }} title={copy.acting.title} at={at(copy.acting.t)} rise={[-300, 0]} />
          {/* The ask and the approval, then approved. */}
          <Panel src="hero" from={s.from} to={copy.approve.ask} view={{ x: 596, y: 585, w: 710 }} box={approval} title={copy.approve.title} at={at(copy.approve.t)} out={at(copy.approve.done)} rise={[300, 0]} pulse />
          <Panel src="hero" from={copy.approve.approved - copy.approve.done} to={copy.approve.approved} view={{ x: 596, y: 735, w: 740 }} box={{ ...approval, h: 190 }} title={copy.approve.title} at={at(copy.approve.done)} rise={[0, 0]} ring />
          {/* The model calls and what this chat cost. */}
          <Panel src="hero" {...s} view={{ x: 1500, y: 350, w: 280 }} box={{ x: 1264, y: 690, w: 560, h: 340 }} title={copy.record.title} at={at(copy.record.t)} rise={[0, 40]} />
        </AbsoluteFill>
      ),
    },
  ]
}
