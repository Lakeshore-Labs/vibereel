import { AbsoluteFill, Img, Sequence } from 'remotion'
import { AppWindow, Hammer } from 'lucide-react'
import { Logo } from '../../logos'
import { AppHub, Chip, ClientCard, Diagram, Headline, Panel, Pop, Shot, atRec, card, shotLen, type BeatProps, type Part } from '../../src/parts'
import { color, font, hold, layout, sec, type } from '../../src/theme'
import { datasets } from '../../data'

const d = datasets.meridian
const refundOps = d.organization.matrices.find((m) => m.on === 'Refunds')!.kinds.flatMap(([, ops]) => ops.map(([op]) => op))

const copy = {
  eyebrow: '13 · Use it from anywhere',
  headline: ['Every app is an *MCP server.*'],
  hub: { title: d.org.name, sub: `refunds.${d.org.domain}/mcp · incidents.${d.org.domain}/mcp · …` },
  claude: 'Claude',
  chatgpt: 'ChatGPT',
  claudeProof: 'Add custom connector',
  call: { op: 'requestRefund', args: d.mcp.args },
  app: { label: "The app's own page", sub: 'an MCP App, right in the chat' },
  approval: 'Its approval, in Claude',
  ask: d.mcp.change,
  built: { label: 'Built Refunds v15', sub: `live on ${d.org.name}'s desktop` },
  // The voice-over (vo.txt), phrase by phrase, on the picture it names.
  say: { hub: 'Every app is an MCP server.', call: 'Use it, even build it, from Claude or ChatGPT,', chat: 'its pages right in the chat.' },
}

// The middle of each client's home screen.
const home = { x: 260, y: 150, w: 1005, h: 516 }

const clientTitle = (name: string, logo?: string) => (
  <span style={{ display: 'flex', alignItems: 'center', gap: 10, textTransform: 'none', letterSpacing: 0, fontFamily: font.display, fontWeight: 700, fontSize: 22 }}>
    {logo && <Logo name={logo} size={26} img={Img} />}{name}
  </span>
)

// The diagram: Meridian's apps in the middle, Claude and ChatGPT wired to them, the proof each is really
// connected; a request travels the line, requestRefund lights, the app's own approval screen appears in the chat,
// and the change comes back built. Then the chat itself.
export default function mcp({ recorded }: BeatProps): Part[] {
  const s = { from: 1.2, to: 9.0 }
  const t = (x: number) => hold(x)
  const L = { x: layout.margin, w: 480 }
  const R = { x: layout.W - layout.margin - 480, w: 480 }
  const hub = { x: layout.W / 2, y: 600 }
  const nodes = [
    { id: 'hub-l', x: hub.x - 280, y: hub.y - 80, at: t(0.4), el: null },
    { id: 'hub-r', x: hub.x + 280, y: hub.y - 80, at: t(0.4), el: null },
    { id: 'claude', x: L.x + L.w, y: 460, at: t(0.9), el: null },
    { id: 'chatgpt', x: R.x, y: 460, at: t(1.2), el: null },
  ]
  const edges = [
    { a: 'claude', b: 'hub-l', at: t(1.5), bend: -40 },
    { a: 'chatgpt', b: 'hub-r', at: t(1.7), bend: 40 },
  ]
  const call = t(5.2), lit = call + t(1.1), appAt = lit + t(0.4), ask = appAt + t(3.0), back = ask + t(1.4), built = back + t(1.1)
  const packets = [
    // A labelled packet stops short of the hub, and the ask rides high, so no label covers the hub's title.
    { a: 'claude', b: 'hub-l', at: call, span: [0, 0.55] as [number, number], label: <span style={{ ...card, display: 'block', padding: '6px 12px', fontFamily: font.mono, fontSize: 18 }}>{copy.call.op}</span> },
    { a: 'chatgpt', b: 'hub-r', at: call + t(0.5) },
    { a: 'claude', b: 'hub-l', at: ask, span: [0, 0.35] as [number, number], label: <span style={{ ...card, display: 'block', padding: '6px 12px', fontSize: 18, transform: 'translateY(-40px)' }}>{copy.ask}</span> },
    { a: 'hub-l', b: 'claude', at: back },
  ]
  return [
    {
      // Holds until the change has come back built.
      len: built + t(3.0), enter: 'whip', exit: 'zoom', caption: true, say: [{ at: 0, say: copy.say.hub, caption: false }, { at: call, say: copy.say.call }], keep: built + t(3.0),
      el: (
        <AbsoluteFill>
          <Headline lines={copy.headline} eyebrow={copy.eyebrow} x={layout.margin} y={70} w={layout.W - layout.margin * 2} align="center" size={type.sizes.headline * 0.8} at={0} />
          <ClientCard src="clients/claude-home.jpg" title={clientTitle(copy.claude, 'Claude')} x={L.x} y={340} w={L.w} at={t(0.9)} crop={home} />
          <ClientCard src="clients/chatgpt-home.jpg" title={clientTitle(copy.chatgpt, 'OpenAI')} x={R.x} y={340} w={R.w} at={t(1.2)} crop={home} />
          <ClientCard src="clients/claude-add-connector.jpg" title={copy.claudeProof} x={L.x + 40} y={660} w={L.w - 40} at={t(2.8)} out={call - t(0.2)} ring crop={{ x: 500, y: 170, w: 530, h: 445 }} />
          {/* Over the cards, so a packet's label rides above them. */}
          <Diagram nodes={[...nodes, { id: 'hub', x: hub.x, y: hub.y, at: t(0.4), el: <AppHub title={copy.hub.title} sub={copy.hub.sub} apps={d.applications.apps} ops={refundOps} lit={{ [copy.call.op]: lit }} /> }]} edges={edges} packets={packets} />
          {/* The app's own approval page, cut from the chat recording: it arrives pending, and is approved. */}
          <Sequence from={appAt} layout="none">
            <Panel src="mcp" from={2.1} to={4.6} view={{ x: 328, y: 163, w: 576 }} box={{ x: L.x, y: 650, w: L.w, h: 182 }} title={copy.approval} />
          </Sequence>
          <Pop at={built} x={L.x} y={830} from={[hub.x - 200, hub.y]}><Chip icon={<Hammer size={24} />} accent label={copy.built.label} sub={copy.built.sub} size={22} /></Pop>
        </AbsoluteFill>
      ),
    },
    {
      // Holds until the approval card in the chat is approved.
      len: shotLen(s.from, s.to), enter: 'zoom', exit: 'drop', caption: true, say: copy.say.chat, keep: sec(5.0),
      el: <McpShot recorded={recorded} s={s} />,
    },
  ]
}

const McpShot = ({ recorded, s }: { recorded: BeatProps['recorded']; s: { from: number; to: number } }) => {
  const at = atRec(s.from)
  return (
    <AbsoluteFill>
      <Shot id="mcp" rec={recorded} {...s} box={{ x: 600, y: 170, w: 1224 }} tilt={[3, -6]} tiltTo={[1, -2]}
        cam={[{ t: 1.2, zoom: 1.6, x: 0.38, y: 0.18 }, { t: 6.2, zoom: 1.5, x: 0.45, y: 0.5, d: 1.2 }, { t: 8.4, zoom: 1 }]} />
      <Pop at={at(2.6)} x={layout.margin} y={300} from={[900, 450]}><Chip icon={<AppWindow size={26} />} accent label={copy.app.label} sub={copy.app.sub} size={22} /></Pop>
    </AbsoluteFill>
  )
}
