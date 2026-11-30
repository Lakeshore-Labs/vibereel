import { AbsoluteFill, Img } from 'remotion'
import { AppWindow, Bot, KeyRound, Monitor, Network, Package, Plug, Server, ShieldCheck, Workflow } from 'lucide-react'
import { Logo } from '../../logos'
import { Assemble, Binary, Boundary, Chip, Diagram, Headline, Inset, Node, OV, Pop, Struck, Target, Terminal, card, type BeatProps, type Part } from '../../src/parts'
import { color, font, hold, layout, type } from '../../src/theme'
import { datasets } from '../../data'

const d = datasets.meridian

const copy = {
  eyebrow: '14 · Where it runs',
  headline: ['Runs where you *need it.*'],
  product: 'appbox',
  pieces: [
    { label: 'Desktop', icon: <Monitor size={24} /> },
    { label: 'Apps', icon: <AppWindow size={24} /> },
    { label: 'Assistants', icon: <Bot size={24} /> },
    { label: 'Workflows', icon: <Workflow size={24} /> },
    { label: 'Access', icon: <KeyRound size={24} /> },
    { label: 'Connections', icon: <Plug size={24} /> },
    { label: 'MCP', icon: <Network size={24} /> },
  ],
  binarySub: 'one Go binary',
  single: { label: 'Single binary', sub: 'copy it, run it' },
  // Copy it, run it: the binary copied to a server and serving.
  run: [
    { text: `scp appbox ${d.org.slug}-eu:/opt/`, type: 'command', delay: 4 },
    { text: 'appbox  100%  48MB', type: 'log', delay: 2 },
    { text: './appbox serve', type: 'command', delay: 4 },
    { text: 'listening on :443', type: 'success', delay: 4 },
  ] as const,
  noContainers: { stack: 'Docker · Kubernetes', label: 'No Docker, no Kubernetes required', sub: 'no containers needed' },
  targets: [
    // Our own mark: the accent square on ink, as on the binary.
    { mark: <span style={{ width: 52, height: 52, background: color.ink, display: 'grid', placeItems: 'center' }}><span style={{ width: 20, height: 20, background: color.accent }} /></span>, label: 'Our cloud', sub: 'EU · US' },
    { logo: 'AWS', label: 'AWS', sub: 'your account' },
    { logo: 'Google Cloud', label: 'Google Cloud', sub: 'your project' },
    { logo: 'Azure', label: 'Azure', sub: 'your tenant' },
    { mark: <Server size={52} color={color.ink} />, label: 'Your servers', sub: 'bare metal · on-prem' },
  ],
  inside: { eyebrow: 'Inside the organization', headline: ['Your data never *leaves.*'] },
  boundary: { label: `${d.org.name} · your cloud`, tag: 'EU' },
  db: { label: 'Your Postgres', sub: `${d.org.slug} · eu-west` },
  stays: { label: 'Data stays in the organization', sub: `inside ${d.org.name}` },
  sso: { label: 'Sign-in', sub: 'SSO · OIDC · e.g. Okta', call: 'sign-in · OIDC' },
  ai: { label: 'AI clients', sub: 'Claude · ChatGPT', call: 'requestRefund' },
  conn: { label: 'Connections', sub: 'Stripe · Linear · …', call: 'stripe.refunds.create' },
  only: 'Only operation calls cross',
  // The voice-over (vo.txt), phrase by phrase, on the picture it names.
  say: { where: 'It runs where you need it:', one: 'one binary,', clouds: 'on our cloud or yours,', data: 'and your data never leaves your organization.' },
}

const t = (x: number) => hold(x)
const op = (s: string) => <span style={{ ...card, display: 'block', transform: 'translateX(-40px)', padding: '6px 12px', fontFamily: font.mono, fontSize: 18, color: color.ink }}>{s}</span>

// Every piece collapses into one binary; it is single and needs no containers; it drops onto each place it runs.
// Then inside one customer's boundary: the binary and its Postgres trade data that never leaves, while sign-in,
// AI clients and connections outside reach it only by operation calls.
export default function infra(_: BeatProps): Part[] {
  const join = t(2.2), clouds = join + t(1.8)
  const tw = 300, gap = 40, tx = (layout.W - (copy.targets.length * tw + (copy.targets.length - 1) * gap)) / 2
  const drop = (i: number) => clouds + t(0.4) + i * t(0.45)
  return [
    {
      len: drop(copy.targets.length - 1) + t(2.0), enter: 'fade', exit: 'collapse', keep: true, caption: true,
      say: [{ at: 0, say: copy.say.where, caption: false }, { at: join, say: copy.say.one }, { at: clouds, say: copy.say.clouds }],
      el: (
        <AbsoluteFill>
          <Headline lines={copy.headline} eyebrow={copy.eyebrow} x={layout.margin} y={64} w={1100} size={type.sizes.sideHeadline * 0.8} at={0} />
          <Assemble pieces={copy.pieces} x={layout.W / 2} y={480} rx={520} ry={180} at={t(0.4)} join={join}>
            <Binary name={copy.product} sub={copy.binarySub} size={52} />
          </Assemble>
          <Pop at={join + t(0.7)} x={layout.margin} y={300} from={[layout.W / 2 - 200, 480]}>
            <Chip icon={<Package size={26} />} accent label={copy.single.label} sub={copy.single.sub} />
          </Pop>
          <Pop at={join + t(0.9)} x={layout.margin} y={410} from={[layout.W / 2 - 200, 480]}>
            <Terminal lines={[...copy.run]} x={0} y={0} w={700} h={230} scale={0.58} at={join + t(0.9)} />
          </Pop>
          <Pop at={join + t(1.1)} x={1270} y={400} from={[layout.W / 2 + 200, 480]}>
            <div style={{ ...card, display: 'flex', flexDirection: 'column', gap: 12, width: 560 }}>
              <Struck at={join + t(1.6)}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 12, ...type.mono, fontSize: 22, color: color.ink }}>
                  <Logo name="Docker" size={40} img={Img} /><Logo name="Kubernetes" size={40} img={Img} />{copy.noContainers.stack}
                </span>
              </Struck>
              <span style={{ ...type.label, fontSize: 26 }}>{copy.noContainers.label}</span>
              <span style={{ ...type.mono, fontSize: 15, color: color.accent }}>{copy.noContainers.sub}</span>
            </div>
          </Pop>
          {copy.targets.map((g, i) => (
            <Target key={g.label} x={tx + i * (tw + gap)} y={650} w={tw} at={clouds + i * t(0.12)} lit={drop(i)} label={g.label} sub={g.sub}
              mark={g.logo ? <Logo name={g.logo} size={56} img={Img} /> : g.mark} badge={<Binary name={copy.product} size={20} />} />
          ))}
        </AbsoluteFill>
      ),
    },
    {
      len: OV + t(7.4), enter: 'fade', exit: 'fade', keep: true, caption: true, say: [{ at: hold(0.3), say: copy.say.data }],
      el: <Inside />,
    },
  ]
}

const Inside = () => {
  const t = (x: number) => OV + hold(x)
  const bin = { x: 1010, y: 490 }, db = { x: 1540, y: 490 }
  const nodes = [
    { id: 'bin', ...bin, at: t(0.6), el: <Binary name={copy.product} sub={copy.binarySub} size={36} /> },
    { id: 'db', ...db, at: t(1.0), el: <Node marks={<Logo name="PostgreSQL" size={40} img={Img} />} label={copy.db.label} sub={copy.db.sub} /> },
    { id: 'sso', x: 330, y: 350, at: t(2.6), el: <Node marks={<span style={{ width: 34, height: 34, background: color.ink, display: 'grid', placeItems: 'center' }}><KeyRound size={22} color={color.onInk} /></span>} label={copy.sso.label} sub={copy.sso.sub} w={300} /> },
    { id: 'ai', x: 330, y: 520, at: t(2.8), el: <Node marks={<><Logo name="Claude" size={34} img={Img} /><Logo name="OpenAI" size={34} img={Img} /></>} label={copy.ai.label} sub={copy.ai.sub} w={300} /> },
    { id: 'conn', x: 330, y: 690, at: t(3.0), el: <Node marks={<><Logo name="Stripe" size={34} img={Img} /><Logo name="Linear" size={34} img={Img} /></>} label={copy.conn.label} sub={copy.conn.sub} w={300} /> },
    // Edge anchors on the cards' sides.
    { id: 'bin-l', x: bin.x - 108, y: bin.y, at: 0, el: null },
    { id: 'bin-r', x: bin.x + 108, y: bin.y, at: 0, el: null },
    { id: 'db-l', x: db.x - 145, y: db.y, at: 0, el: null },
    { id: 'sso-r', x: 480, y: 350, at: 0, el: null },
    { id: 'ai-r', x: 480, y: 520, at: 0, el: null },
    { id: 'conn-r', x: 480, y: 690, at: 0, el: null },
  ]
  const edges = [
    { a: 'bin-r', b: 'db-l', at: t(1.3), bend: -40 },
    { a: 'db-l', b: 'bin-r', at: t(1.4), bend: -40 },
    { a: 'sso-r', b: 'bin-l', at: t(3.0), bend: 30 },
    { a: 'ai-r', b: 'bin-l', at: t(3.2) },
    { a: 'bin-l', b: 'conn-r', at: t(3.4), bend: -30 },
  ]
  // Data circulates between the binary and its database for the whole shot; it never takes an outside line.
  // One each way at a time, the return half a trip behind, so they never bunch.
  const data = Array.from({ length: 6 }, (_, i) => [
    { a: 'bin-r', b: 'db-l', at: t(1.6 + i * 1.0), dur: 0.9 },
    { a: 'db-l', b: 'bin-r', at: t(2.1 + i * 1.0), dur: 0.9 },
  ]).flat()
  const calls = [
    { a: 'sso-r', b: 'bin-l', at: t(3.8), span: [0, 0.85] as [number, number], label: op(copy.sso.call) },
    { a: 'ai-r', b: 'bin-l', at: t(4.8), span: [0, 0.85] as [number, number], label: op(copy.ai.call) },
    { a: 'bin-l', b: 'conn-r', at: t(5.8), span: [0.15, 1] as [number, number], label: op(copy.conn.call) },
  ]
  return (
    <AbsoluteFill>
      <Headline lines={copy.inside.headline} eyebrow={copy.inside.eyebrow} x={layout.margin} y={64} w={1700} size={type.sizes.sideHeadline * 0.72} at={OV - hold(0.4)} />
      <Boundary x={720} y={250} w={1100} h={580} label={copy.boundary.label} tag={copy.boundary.tag} at={t(0)} />
      <Diagram nodes={nodes} edges={edges} packets={[...data, ...calls]} />
      <Pop at={t(2.3)} x={1060} y={700} from={[bin.x, bin.y]}><Chip icon={<ShieldCheck size={24} />} accent label={copy.stays.label} sub={copy.stays.sub} size={22} /></Pop>
      {/* On the boundary's edge, below where the calls cross it. */}
      <Pop at={t(4.0)} x={560} y={670}><span style={{ ...type.mono, fontSize: 22, color: color.accent, background: color.paper, padding: '4px 10px', display: 'block' }}>{copy.only}</span></Pop>
    </AbsoluteFill>
  )
}
