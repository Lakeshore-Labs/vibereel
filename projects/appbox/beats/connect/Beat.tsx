import { AbsoluteFill, Img, Sequence } from 'remotion'
import { Logo, brand, logoSrc } from '../../logos'
import { CountGrid } from '@lakeshore-labs/video-vibe/components/count-grid'
import { Chip, CountBand, Headline, Inset, LogoWall, Panel, Pop, Shot, atRec, card, shotLen, type BeatProps, type Part } from '../../src/parts'
import { color, font, hold, layout, sec, titleHold, type } from '../../src/theme'
import { datasets } from '../../data'

const d = datasets.meridian
const conn = (name: string) => d.connections.list.find((c) => c.name === name)!

const copy = {
  title: 'Connect the tools you *already run.*',
  eyebrow: '04 · Connect',
  headline: ['Your tools,', '*plugged in.*'],
  url: `${d.org.domain}/connections`,
  tools: [
    { name: 'Linear', t: 1.6 },
    { name: 'Sentry', t: 2.8 },
    { name: 'Stripe', t: 4.0 },
  ].map((x) => ({ ...x, sub: `${conn(x.name).ops} operations · connected` })),
  registry: { from: '16', to: '9,000+', noun: 'MCP servers', title: 'The MCP Registry', t: 4.5 },
  // Each tool's real logo, from logos/.
  tiles: ['Stripe', 'Linear', 'Sentry', 'Notion', 'Jira', 'Zapier', 'Figma', 'Slack', 'Salesforce', 'HubSpot', 'GitHub', 'Google Workspace', 'Canva', 'Monday', 'Datadog', 'Confluence'],
  // The voice-over (vo.txt), phrase by phrase, on the picture it names.
  say: { wall: 'Wired to the tools you already run: Stripe, Linear, Sentry, Notion,', registry: 'and thousands more.' },
}

// Tools drift in around the line; then the Connections page, at its own address: Linear, Sentry, and Stripe, where
// it ends lit, each chip in its tool's colour; the MCP Registry lifted out, and the count runs up.
export default function connect({ recorded }: BeatProps): Part[] {
  const s = { from: 0.8, to: 5.0 }
  const at = atRec(s.from)
  const box = { x: 560, y: 170, w: 1264 }
  const wall = titleHold(copy.title) + hold(0.6)
  return [
    { len: wall, enter: 'whip', exit: 'zoom', caption: true, say: copy.say.wall, el: <LogoWall names={copy.tiles} headline={copy.title} len={wall} /> },
    {
      len: shotLen(s.from, s.to), enter: 'zoom', exit: 'zoom', origin: '50% 55%', caption: true, say: [{ at: at(copy.registry.t), say: copy.say.registry }], keep: at(copy.registry.t) + hold(1.6),
      el: (
        <AbsoluteFill>
          <Headline lines={copy.headline} eyebrow={copy.eyebrow} x={layout.margin} y={110} w={440} size={type.sizes.sideHeadline * 0.75} at={hold(0.2)} />
          {/* The push keeps the page's whole width, its header actions and "Remove from Meridian" in frame. */}
          <Shot id="connect" rec={recorded} {...s} box={box} tilt={[3, -5]} tiltTo={[1, -2]} url={copy.url}
            cam={[{ t: 1.4, zoom: 1.2, x: 0.6, y: 0.3 }, { t: 4.3, zoom: 1 }]} />
          {copy.tools.map((x, i) => (
            <Pop key={x.name} at={at(x.t)} x={layout.margin} y={380 + i * 116} from={[700, 380 + i * 116]}><Chip icon={<Logo name={x.name} size={30} img={Img} />} tint={brand(x.name).color} label={x.name} sub={x.sub} /></Pop>
          ))}
          {/* The registry dialog, cut from later in the same recording (it opens at 6.7s). */}
          <Panel src="connect" from={7.4} to={7.5} view={{ x: 577, y: 242, w: 767 }} box={{ x: 1100, y: 320, w: 720, h: 560 }} title={copy.registry.title} at={at(copy.registry.t) + hold(0.2)} rise={[0, 300]} ring />
          {/* The tools here, then every cell fills: thousands more, one search away. */}
          <Sequence from={at(copy.registry.t)} layout="none">
            <Pop at={0} x={layout.margin} y={700} from={[800, 600]}>
              <div style={{ ...card, padding: 0, width: 460, height: 259, overflow: 'hidden', position: 'relative' }}>
                <Inset x={0} y={0} scale={460 / layout.W}>
                  <CountGrid from={copy.registry.from} to={copy.registry.to} noun={copy.registry.noun} cards={copy.tiles.filter((n) => brand(n).path).map((n) => logoSrc(n, color.ink))} inkFrom={color.ink} inkTo={color.accent} fontFamily={font.display} />
                </Inset>
                <CountBand at={sec(0.85)} label={`${copy.registry.to} ${copy.registry.noun}`} />
              </div>
            </Pop>
          </Sequence>
        </AbsoluteFill>
      ),
    },
  ]
}
