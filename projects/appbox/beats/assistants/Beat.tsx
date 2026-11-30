import type { ReactNode } from 'react'
import { AbsoluteFill, Img, useCurrentFrame } from 'remotion'
import { Bot, CircleDollarSign, Hand, NotebookPen, ShieldCheck, Users, Wrench } from 'lucide-react'
import { Logo } from '../../logos'
import { Chip, Headline, Panel, Pop, Shot, atRec, card, shotLen, type BeatProps, type Part } from '../../src/parts'
import { FPS, color, font, hold, layout, radius, type } from '../../src/theme'
import { datasets } from '../../data'
import { editor } from '../../data/meridian'

const d = datasets.meridian

const copy = {
  eyebrow: '09 · Assistants',
  headline: ['Your assistant.', '*Your rules.*'],
  url: `${d.org.domain}/assistants/refunds-desk`,
  instructions: { label: 'Its instructions', sub: 'Over $250, an approver says yes first.', t: 1.2 },
  strip: { title: 'Provider · Model · Harness', t: 3.0 },
  hosted: 'Hosted',
  open: 'Open models · your servers',
  selfHosted: 'Self-hosted',
  // The app's own providers: hosted, then open (Self-hosted is Ollama, vLLM or Hugging Face, as in the app).
  providers: { hosted: editor.providers.filter((p) => !p.open), open: editor.providers.filter((p) => p.open) },
  // The choices as the recording makes them, at the second each lands: Opus, then an open model, held.
  models: [
    { t: 0, provider: 'Anthropic', name: 'Claude Sonnet 5.5', price: '$0.04', where: 'Hosted by Anthropic' },
    { t: 3.88, provider: 'Anthropic', name: 'Claude Opus 5.5', price: '$0.11', where: 'Hosted by Anthropic' },
    { t: 4.86, provider: 'Llama', name: 'Llama 5 70B', price: '$0.003', where: 'Open model · runs on your servers', open: true },
  ],
  harnesses: [{ name: 'Built-in loop', sub: 'the default' }, { name: 'Pi', sub: 'open source' }, { name: 'Claude Code', sub: 'Anthropic' }],
  harnessAt: 7.91,
  ops: {
    headline: ['Exactly what', 'it *may use.*'],
    list: [
      { icon: ShieldCheck, label: 'approveRefund', sub: 'Approvers only', t: 8.95 },
      { icon: Hand, label: 'Stripe create_refund', sub: 'Needs approval', t: 9.92, accent: true },
      { icon: CircleDollarSign, label: '$50 spend limit', sub: 'a month · stops, tells the editors', t: 11.09 },
      { icon: Wrench, label: 'Ask before writes', sub: 'every change waits for a yes', t: 11.84 },
      { icon: Users, label: `Shared with Finance`, sub: 'can chat', t: 13.8 },
    ],
  },
  test: {
    headline: ['It reads,', 'then *asks.*'],
    title: 'Tried as Finance',
    waiting: { label: 'Over $250 → asks first', sub: 'Waiting on you · nothing runs without a yes', t: 18.55 },
  },
  // The voice-over (vo.txt), phrase by phrase, on the picture it names.
  say: { team: 'Give each team an assistant:', instructions: 'its instructions,', model: 'its model,', ops: 'and exactly which operations it may use.' },
}

// The choice the recording is on at footage second `t`.
const modelAt = (t: number) => [...copy.models].reverse().find((m) => t >= m.t)!

const Label = ({ children }: { children: ReactNode }) => <div style={{ ...type.mono, fontSize: 14, marginBottom: 12 }}>{children}</div>

// A provider's tile and its name under it, ringed in the accent while it is the one picked.
const Pick = ({ on, name, children }: { on: boolean; name: string; children: ReactNode }) => (
  <span style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center', gap: 10, width: 62 }}>
    <span style={{ display: 'inline-flex', outline: on ? `3px solid ${color.accent}` : `1px solid transparent`, outlineOffset: 3, borderRadius: radius.card, transform: `scale(${on ? 1.08 : 1})`, opacity: on ? 1 : 0.85 }}>{children}</span>
    <span style={{ fontFamily: font.mono, fontSize: 12, lineHeight: 1.15, textAlign: 'center', color: on ? color.accent : color.body, fontWeight: on ? 600 : 500 }}>{name}</span>
  </span>
)
const ProviderTile = ({ p, on }: { p: (typeof editor.providers)[number]; on: boolean }) => (
  <Pick on={on} name={p.name}><Logo name={p.logo} size={46} img={Img} /></Pick>
)

// The three choices, lifted out of the page: every provider (hosted and open), the model and its cost, the harness.
// It follows the recording: Opus, then Llama, an open model on Meridian's servers, held; the Pi harness.
const Strip = ({ from, w }: { from: number; w: number }) => {
  const f = useCurrentFrame()
  const t = from + f / FPS
  const m = modelAt(t)
  const harness = t >= copy.harnessAt ? 1 : 0
  return (
    <div style={{ ...card, width: w, padding: '22px 26px' }}>
      <div style={{ ...type.mono, fontSize: 16, color: color.ink, display: 'flex', alignItems: 'center', gap: 10, marginBottom: 18 }}>
        <span style={{ width: 9, height: 9, background: color.accent }} />{copy.strip.title}
      </div>
      <Label>{copy.hosted}</Label>
      <div style={{ display: 'flex', gap: 10, marginBottom: 16 }}>
        {copy.providers.hosted.map((p) => <ProviderTile key={p.name} p={p} on={m.provider === p.name} />)}
      </div>
      <Label><span style={{ color: color.accent }}>{copy.open}</span></Label>
      <div style={{ display: 'flex', gap: 10, marginBottom: 24, alignItems: 'flex-start' }}>
        {copy.providers.open.filter((p) => !p.via).map((p) => <ProviderTile key={p.name} p={p} on={m.provider === p.name} />)}
        {copy.providers.open.filter((p) => p.via).map((p) => (
          <div key={p.name} style={{ display: 'flex', flexDirection: 'column', gap: 6, marginLeft: 4, paddingLeft: 12, borderLeft: `1px solid ${color.line}` }}>
            <div style={{ display: 'flex', gap: 8 }}>{p.via!.map((v) => <Pick key={v} on={false} name={v}><Logo name={v} size={46} img={Img} /></Pick>)}</div>
            <span style={{ ...type.mono, fontSize: 11, textAlign: 'center' }}>{p.name}</span>
          </div>
        ))}
      </div>
      <div style={{ borderTop: `1px solid ${color.line}`, paddingTop: 18, marginBottom: 20 }}>
        <Label>Model</Label>
        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
          <span style={{ ...type.label, fontSize: 32 }}>{m.name}</span>
          <span style={{ ...type.label, fontSize: 32, color: m.open ? color.accent : color.ink }}>{m.price}<span style={{ ...type.mono, fontSize: 13 }}> a chat</span></span>
        </div>
        <div style={{ marginTop: 10, height: 34 }}>
          {m.open
            ? <span style={{ ...type.mono, fontSize: 15, color: color.onAccent, background: color.accent, padding: '7px 12px' }}>{m.where}</span>
            : <span style={{ ...type.mono, fontSize: 15 }}>{m.where}</span>}
        </div>
      </div>
      <div style={{ borderTop: `1px solid ${color.line}`, paddingTop: 18 }}>
        <Label>Harness</Label>
        <div style={{ display: 'flex', gap: 12 }}>
          {copy.harnesses.map((h, i) => (
            <div key={h.name} style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 10, padding: 10, border: `${i === harness ? 3 : 1}px solid ${i === harness ? color.accent : color.line}`, borderRadius: radius.card }}>
              {i === 0 && <span style={{ width: 36, height: 36, background: color.ink, display: 'grid', placeItems: 'center' }}><Bot size={22} color={color.onInk} /></span>}
              {i === 1 && <span style={{ width: 36, height: 36, background: color.ink, color: color.onInk, display: 'grid', placeItems: 'center', fontFamily: font.display, fontWeight: 800, fontSize: 24 }}>π</span>}
              {i === 2 && <Logo name="Claude Code" size={36} img={Img} />}
              <div>
                <div style={{ ...type.label, fontSize: 17 }}>{h.name}</div>
                <div style={{ ...type.mono, fontSize: 11 }}>{h.sub}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

// Finance's Refunds Desk: a line of instructions; the provider, model and harness (an open model on its own
// servers, then Claude); which operations it may use and its limits; then a test chat where it reads and asks.
export default function assistants({ recorded }: BeatProps): Part[] {
  const a = { from: 0.3, to: 8.8 }
  const b = { from: 8.8, to: 14.5 }
  const c = { from: 14.6, to: 18.7 }
  const at = atRec(a.from), bt = atRec(b.from), ct = atRec(c.from)
  const shotA = { x: layout.margin, y: 196, w: 1060 }
  return [
    {
      len: shotLen(a.from, a.to), enter: 'zoom', exit: 'whip', caption: true, keep: true,
      say: [{ at: 0, say: copy.say.team }, { at: at(copy.instructions.t), say: copy.say.instructions }, { at: at(copy.models[1].t), say: copy.say.model }],
      el: (
        <AbsoluteFill>
          <Headline lines={[copy.headline.join(' ')]} eyebrow={copy.eyebrow} x={layout.margin} y={64} w={1400} size={type.sizes.sideHeadline * 0.8} at={hold(0.2)} />
          <Shot id="assistants" rec={recorded} {...a} box={shotA} tilt={[2, 4]} tiltTo={[1, 2]} url={copy.url}
            cam={[{ t: 0.9, zoom: 1.6, x: 0.33, y: 0.25 }, { t: 3.5, zoom: 1.6, x: 0.33, y: 0.47 }]} />
          <Pop at={at(copy.instructions.t)} out={at(copy.strip.t)} x={1220} y={260} from={[700, 300]}>
            <Chip icon={<NotebookPen size={24} />} label={copy.instructions.label} sub={copy.instructions.sub} size={22} />
          </Pop>
          <Pop at={at(copy.strip.t)} x={1220} y={230} from={[900, 300]}><Strip from={a.from} w={640} /></Pop>
        </AbsoluteFill>
      ),
    },
    {
      len: shotLen(b.from, b.to), enter: 'whip', exit: 'collapse', caption: true, settle: true, keep: true, say: [{ at: bt(copy.ops.list[0].t), say: copy.say.ops }],
      el: (
        <AbsoluteFill>
          <Headline lines={copy.ops.headline} x={layout.margin} y={130} w={540} size={type.sizes.sideHeadline * 0.8} at={hold(0.2)} />
          <Shot id="assistants" rec={recorded} {...b} box={{ x: 680, y: 170, w: 1140 }} tilt={[2, -4]} tiltTo={[1, -2]} url={copy.url}
            cam={[{ t: 8.95, zoom: 1.3, x: 0.35, y: 0.75 }, { t: 11.2, x: 0.78, y: 0.82 }, { t: 12.95, zoom: 1.4, x: 0.8, y: 0.3 }]} />
          {copy.ops.list.map((o, i) => (
            <Pop key={o.label} at={bt(o.t)} x={layout.margin} y={340 + i * 100} from={[-520, 340 + i * 100]}>
              <Chip icon={<o.icon size={24} />} accent={o.accent} label={o.label} sub={o.sub} size={22} />
            </Pop>
          ))}
        </AbsoluteFill>
      ),
    },
    {
      len: shotLen(c.from, c.to), enter: 'collapse', exit: 'zoom', caption: true, keep: true,
      el: (
        <AbsoluteFill>
          <Headline lines={copy.test.headline} x={layout.margin} y={150} w={620} size={type.sizes.sideHeadline} at={hold(0.2)} />
          <Panel src="assistants" {...c} view={{ x: 1262, y: 248, w: 610 }} box={{ x: 820, y: 200, w: 1000, h: 700 }} title={copy.test.title} at={0} ring />
          <Pop at={ct(copy.test.waiting.t)} x={layout.margin} y={560} from={[1000, 650]}>
            <Chip icon={<Hand size={24} />} accent label={copy.test.waiting.label} sub={copy.test.waiting.sub} size={22} />
          </Pop>
        </AbsoluteFill>
      ),
    },
  ]
}
