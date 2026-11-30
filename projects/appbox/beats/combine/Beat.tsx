import type { ReactNode } from 'react'
import { AbsoluteFill } from 'remotion'
import { CircleCheck, Hand, Monitor, MessagesSquare, Plug, Sparkles, Undo2, Workflow } from 'lucide-react'
import { Chip, Diagram, Headline, Inset, Node, Pop, Shot, atRec, shotLen, type BeatProps, type Part } from '../../src/parts'
import { WordGather } from '@lakeshore-labs/video-vibe/components/word-gather'
import { clear, color, font, hold, layout, sec, type } from '../../src/theme'
import { datasets } from '../../data'

const d = datasets.meridian

const copy = {
  eyebrow: 'Beyond software · Combine anything',
  headline: ['Built the same way,', 'everything *combines.*'],
  build: ['One request,', '*one new app.*'],
  run: ['A 1★ review,', '*recovered.*'],
  url: `${d.org.domain}/builder/review-recovery`,
  apps: [
    { id: 'social', label: 'Social', sub: 'reviews · replies', icon: <MessagesSquare size={22} /> },
    { id: 'refunds', label: 'Refunds', sub: 'cases · approvals', icon: <Undo2 size={22} /> },
    { id: 'devices', label: 'Devices', sub: 'returns-desk screen', icon: <Monitor size={22} /> },
  ],
  app: { label: 'Review Recovery', sub: 'one new app' },
  bound: { label: 'Bound, not copied', sub: 'api/connections/<app>.yaml', t: 2.6 },
  built: { label: 'Kinds · operations · workflow', sub: 'RecoveryCase · 4 states', t: 4.8 },
  published: { label: 'Published · v1', sub: 'in effect, from one request', t: 6.6 },
  review: { label: '1★ review → RC-1042', sub: 'a refund case opens', t: 8.8 },
  screen: { label: 'On the returns-desk screen', sub: 'devices.showOnScreen', t: 10.8 },
  reply: { label: 'Reply waits for approval', sub: 'nothing public without a person', t: 12.0 },
  // The voice-over (vo.txt), phrase by phrase, on the picture it names.
  say: { combines: 'Built the same way, everything combines:', three: 'reviews, refunds and the returns-desk screen,', joined: 'joined into one new app with one request.' },
}

const Tile = ({ accent, children }: { accent?: boolean; children: ReactNode }) => (
  <span style={{ width: 40, height: 40, background: accent ? color.accent : color.ink, color: color.onInk, display: 'grid', placeItems: 'center' }}>{children}</span>
)
const File = ({ name }: { name: string }) => (
  <span style={{ fontFamily: font.mono, fontSize: 17, color: color.ink, background: color.paper, border: `1px solid ${color.line}`, padding: '5px 10px' }}>{name}</span>
)

// The three apps, built the same way, snap onto a new one through their bindings.
const Snap = () => {
  const t = (x: number) => hold(x)
  const top = 420, bottom = 760, xs = [420, 960, 1500]
  const nodes = [
    ...copy.apps.map((a, i) => ({ id: a.id, x: xs[i], y: top, at: t(0.4 + i * 0.25), el: <Node marks={<Tile>{a.icon}</Tile>} label={a.label} sub={a.sub} w={320} /> })),
    ...copy.apps.map((a, i) => ({ id: `${a.id}-out`, x: xs[i], y: top + 42, at: 0, el: null })),
    ...copy.apps.map((a, i) => ({ id: `${a.id}-file`, x: (xs[i] + 960 + (i - 1) * 140) / 2, y: (top + bottom) / 2, at: t(1.6 + i * 0.3), el: <File name={`api/connections/${a.id}.yaml`} /> })),
    ...copy.apps.map((a, i) => ({ id: `${a.id}-in`, x: 960 + (i - 1) * 140, y: bottom - 42, at: 0, el: null })),
    { id: 'app', x: 960, y: bottom, at: t(1.2), el: <Node marks={<Tile accent><Sparkles size={22} /></Tile>} label={copy.app.label} sub={copy.app.sub} w={380} /> },
  ]
  const edges = copy.apps.map((a, i) => ({ a: `${a.id}-out`, b: `${a.id}-in`, at: t(1.5 + i * 0.3) }))
  const packets = copy.apps.map((a, i) => ({ a: `${a.id}-out`, b: `${a.id}-in`, at: t(2.6 + i * 0.35), dur: 0.8 }))
  return (
    <AbsoluteFill>
      <Headline lines={copy.headline} eyebrow={copy.eyebrow} x={layout.margin} y={64} w={1700} size={type.sizes.sideHeadline * 0.8} at={0} />
      <Diagram nodes={nodes} edges={edges} packets={packets} />
    </AbsoluteFill>
  )
}

// The three apps snap onto a new one; straight to its run: a 1★ review opens RC-1042, shows on the returns-desk
// screen, and its reply waits for approval; then how it was made: Dana's one request, Social, Refunds and Devices
// bound in, published.
export default function combine({ recorded }: BeatProps): Part[] {
  const a = { from: 2.0, to: 7.8 } // ends before the recording navigates to the run
  const b = { from: 7.95, to: 13.1 }
  const at = atRec(a.from), bt = atRec(b.from)
  const right = { x: 600, y: 130, w: 1224 }
  const side = { x: layout.margin, w: 480, size: type.sizes.sideHeadline * 0.8 }
  return [
    { len: hold(4.6), enter: 'fade', exit: 'cut', caption: true, say: [{ at: 0, say: copy.say.combines, caption: false }], el: <Snap /> },
    {
      // Holds until the reply waits for approval (12.0s).
      len: shotLen(b.from, b.to), enter: 'cut', exit: 'zoom', caption: true, settle: true, keep: sec(b.to - b.from), say: [{ at: bt(copy.review.t), say: copy.say.three }],
      el: (
        <AbsoluteFill>
          {/* The line drops in out of order and gathers. */}
          <div style={{ position: 'absolute', left: side.x - 20, top: 100, width: side.w + 20, height: 280, overflow: 'hidden' }}>
            <Inset x={(side.w + 20) / 2 - layout.W * 0.55 / 2} y={140 - layout.H * 0.55 / 2} scale={0.55}><WordGather text={copy.run.join(' ').replace(/\*/g, '')} accent={color.accent} fontWeight={800} fontFamily={font.display} theme={clear} /></Inset>
          </div>
          <Shot id="combine" rec={recorded} {...b} box={right} tilt={[3, -5]} tiltTo={[1, -2]} url={copy.url}
            cam={[{ t: b.from, zoom: 1.1, x: 0.6, y: 0.45 }, { t: 9.6, zoom: 1.35, x: 0.62, y: 0.5 }]} />
          <Pop at={bt(copy.review.t)} x={side.x} y={420} from={[900, 500]}><Chip icon={<MessagesSquare size={24} />} label={copy.review.label} sub={copy.review.sub} size={22} /></Pop>
          <Pop at={bt(copy.screen.t)} x={side.x} y={540} from={[1300, 500]}><Chip icon={<Monitor size={24} />} label={copy.screen.label} sub={copy.screen.sub} size={22} /></Pop>
          <Pop at={bt(copy.reply.t)} x={side.x} y={660} from={[1600, 600]}><Chip icon={<Hand size={24} />} accent label={copy.reply.label} sub={copy.reply.sub} size={22} /></Pop>
        </AbsoluteFill>
      ),
    },
    {
      // Opens on Dana's request and the new app's panel together; holds until it is published (7.0s).
      len: shotLen(a.from, a.to), enter: 'zoom', exit: 'collapse', caption: true, keep: sec(7.6 - a.from), say: [{ at: at(copy.built.t), say: copy.say.joined }],
      el: (
        <AbsoluteFill>
          <Headline lines={copy.build} x={side.x} y={110} w={side.w} size={side.size} at={hold(0.2)} />
          <Shot id="combine" rec={recorded} {...a} box={right} tilt={[3, -5]} tiltTo={[1, -2]} url={copy.url}
            cam={[{ t: a.from, zoom: 1.15, x: 0.43, y: 0.47 }, { t: 5.0, zoom: 1.3, x: 0.6, y: 0.6 }]} />
          <Pop at={at(copy.bound.t)} x={side.x} y={400} from={[1300, 400]}><Chip icon={<Plug size={24} />} label={copy.bound.label} sub={copy.bound.sub} size={22} /></Pop>
          <Pop at={at(copy.built.t)} x={side.x} y={520} from={[1300, 700]}><Chip icon={<Workflow size={24} />} label={copy.built.label} sub={copy.built.sub} size={22} /></Pop>
          <Pop at={at(copy.published.t)} x={side.x} y={640} from={[1500, 500]}><Chip icon={<CircleCheck size={24} />} accent label={copy.published.label} sub={copy.published.sub} size={22} /></Pop>
        </AbsoluteFill>
      ),
    },
  ]
}
