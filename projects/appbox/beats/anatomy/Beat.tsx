import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion'
import { Database, GitBranch, LayoutPanelTop, ShieldCheck, Workflow, Zap } from 'lucide-react'
import { Chip, Headline, Panel, Pop, Shot, atRec, shotLen, type BeatProps, type Part } from '../../src/parts'
import { FPS, color, font, hold, layout, radius, shadow, type } from '../../src/theme'
import { datasets } from '../../data'

const d = datasets.meridian

// Recording seconds (public/anatomy/events.json): each part is clicked at its `t`.
const copy = {
  eyebrow: 'Under the hood',
  headline: ['Five parts.', 'Every *app.*'],
  url: `${d.org.domain}/builder`,
  parts: [
    { name: 'Kinds', sub: 'the data', t: 0.7 },
    { name: 'Operations', sub: 'what it can do', t: 2.97 },
    { name: 'Pages', sub: 'what people see', t: 9.53 },
    { name: 'Workflows', sub: 'what runs by itself', t: 11.19 },
    { name: 'Access rules', sub: 'who may do what', t: 12.96 },
  ],
  // The one callout: what starts the workflow, which its page does not say. The other parts' pages name themselves;
  // the operations' implementation is the lifted IMPLEMENTATION field, and the strip's tags.
  callouts: [
    { t: 11.2, until: 12.96, icon: Workflow, label: 'refund · a workflow', sub: 'runs on refunds.requested' },
  ],
  // Each operation's click: generated listRefunds, SQL declineRefund, Go approveRefund, prompt getRisk, connection issueRefund.
  impls: [
    { tag: 'generated', t: 2.98 }, { tag: 'SQL', t: 4.3 }, { tag: 'Go', t: 5.61 }, { tag: 'prompt', t: 6.93 }, { tag: 'connection', t: 8.24 },
  ],
  // The voice-over (vo.txt), phrase by phrase, on the part it names.
  say: {
    intro: 'Underneath, every app is the same simple parts: its data,', ops: 'its operations,', pages: 'its pages,',
    workflows: 'its workflows', access: 'and its access rules.',
  },
}

const icons = [Database, Zap, LayoutPanelTop, GitBranch, ShieldCheck]

// The five parts, a column of tiles: the one on screen lit in the accent, the ones seen stay inked. Operations
// carries its five implementations, each lit as its operation opens.
const Strip = ({ from, w }: { from: number; w: number }) => {
  const f = useCurrentFrame()
  const t = from + f / FPS
  const on = copy.parts.reduce((k, p, i) => (t >= p.t ? i : k), -1)
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, width: w }}>
      {copy.parts.map((p, i) => {
        const lit = i === on
        const seen = i < on
        const q = interpolate(f, [(p.t - from) * FPS, (p.t - from) * FPS + hold(0.3)], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
        const Icon = icons[i]
        return (
          <div key={p.name} style={{
            display: 'flex', alignItems: 'center', gap: 14, padding: '9px 14px', borderRadius: radius.card, boxShadow: lit ? shadow.card : 'none',
            background: lit ? color.surface : 'transparent', border: `1px solid ${lit ? color.accent : color.line}`, transform: `translateX(${lit ? 14 * q : 0}px)`,
          }}>
            <span style={{ width: 40, height: 40, display: 'grid', placeItems: 'center', background: lit ? color.accent : seen ? color.ink : color.line, color: color.onInk, flexShrink: 0 }}>
              <Icon size={22} />
            </span>
            <div style={{ flex: 1 }}>
              <div style={{ ...type.label, fontSize: 24, color: lit || seen ? color.ink : color.muted }}>{p.name}</div>
              <div style={{ ...type.mono, fontSize: 13, marginTop: 4, color: lit ? color.accent : color.muted }}>{p.sub}</div>
              {i === 1 && (
                <div style={{ display: 'flex', gap: 5, marginTop: 8 }}>
                  {copy.impls.map((m) => {
                    const done = t >= m.t
                    const now = done && copy.impls.filter((x) => t >= x.t).pop() === m && lit
                    return (
                      <span key={m.tag} style={{ fontFamily: font.mono, fontSize: 12, padding: '3px 6px', border: `1px solid ${done ? (now ? color.accent : color.ink) : color.line}`, background: now ? color.accent : 'transparent', color: now ? color.onAccent : done ? color.ink : color.muted }}>{m.tag}</span>
                    )
                  })}
                </div>
              )}
            </div>
            <span style={{ fontFamily: font.mono, fontSize: 14, color: color.muted }}>0{i + 1}</span>
          </div>
        )
      })}
    </div>
  )
}

// Refunds' anatomy in the Builder: the Refund kind, an operation of each implementation, the Refunds page, the refund
// workflow and the access rules, each part lit in the strip and named as it is opened.
export default function anatomy({ recorded }: BeatProps): Part[] {
  const a = { from: 0.3, to: 15.9 }
  const at = atRec(a.from)
  const cs = copy.callouts
  const p = copy.parts
  return [
    {
      len: shotLen(a.from, a.to), enter: 'fade', exit: 'zoom', caption: true,
      say: [
        { at: 0, say: copy.say.intro }, { at: at(p[1].t), say: copy.say.ops },
        { at: at(p[2].t), say: copy.say.pages }, { at: at(p[3].t), say: copy.say.workflows }, { at: at(p[4].t - 0.3), say: copy.say.access },
      ],
      el: (
        <AbsoluteFill>
          <Headline lines={copy.headline} eyebrow={copy.eyebrow} x={layout.margin} y={64} w={520} size={type.sizes.sideHeadline * 0.8} at={hold(0.2)} />
          <Pop at={hold(0.5)} x={layout.margin} y={285} from={[layout.margin, 345]}><Strip from={a.from} w={470} /></Pop>
          <Shot id="anatomy" rec={recorded} {...a} box={{ x: 620, y: 135, w: 1204 }} tilt={[2, -4]} tiltTo={[1, -2]} url={copy.url}
            cam={[
              { t: 1.4, zoom: 1.45, x: 0.47, y: 0.42 }, { t: 3.0, zoom: 1.6, x: 0.45, y: 0.3 },
              { t: 9.6, zoom: 1.8, x: 0.42, y: 0.42 }, { t: 11.25, zoom: 1.75, x: 0.55, y: 0.33 }, { t: 13.0, zoom: 1.65, x: 0.47, y: 0.4 },
            ]} />
          {/* The operation's IMPLEMENTATION field alone, lifted out ~1.7x as each operation opens. */}
          <Panel src="anatomy" {...a} view={{ x: 306, y: 254, w: 388 }} box={{ x: 1110, y: 640, w: 680, h: 158 }} at={at(3.3)} out={at(9.45)} rise={[0, 160]} ring />
          {cs.map((c) => (
            <Pop key={c.label} at={at(c.t + 0.15)} out={c.until === undefined ? undefined : at(c.until)} x={layout.margin} y={735} from={[900, 600]}>
              <Chip icon={<c.icon size={24} />} label={c.label} sub={c.sub} size={24} />
            </Pop>
          ))}
        </AbsoluteFill>
      ),
    },
  ]
}
