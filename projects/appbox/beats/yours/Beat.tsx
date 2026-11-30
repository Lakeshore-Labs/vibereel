import { AbsoluteFill, Img } from 'remotion'
import { Server } from 'lucide-react'
import { Logo } from '../../logos'
import { Mark, markSrc } from '../../host/src/marks'
import { LogoCollapse } from '@lakeshore-labs/video-vibe/components/logo-collapse'
import { Chip, Headline, Inset, Panel, Pop, Target, card, type BeatProps, type Part } from '../../src/parts'
import { clear, color, font, hold, layout, sec, type } from '../../src/theme'
import larkspur from '../../brands/larkspur.json'
import tidewell from '../../brands/tidewell.json'
import fernhill from '../../brands/fernhill.json'
import juniper from '../../brands/juniper.json'

const copy = {
  // In the hero recording (beats/hero): Fernhill's members (12.9s), then its roles on Orders (the Roles tab, 15.1s).
  people: { headline: ['Your people', 'and *their roles.*'], title: `${fernhill.domain} · Organization`, members: 12.9, roles: 15.1, at: 1.6 },
  // Two organizations' own pages in their brands, Fernhill's header then Juniper's sign-in: the hero recording's
  // second for each, and its crop.
  pages: [{ t: 13.2, view: { x: 0, y: 150, w: 1300 } }, { t: 18.6, view: { x: 60, y: 0, w: 1860 } }],
  brand: { headline: ['Your brand,', '*on every page.*'], orgs: [['larkspur', larkspur], ['tidewell', tidewell], ['fernhill', fernhill], ['juniper', juniper]] as const },
  cloud: {
    headline: ['On our cloud *or yours.*'],
    targets: [
      // Our own mark: the accent square on ink, as on the binary.
      { mark: <span style={{ width: 52, height: 52, background: color.ink, display: 'grid', placeItems: 'center' }}><span style={{ width: 20, height: 20, background: color.accent }} /></span>, label: 'Our cloud', sub: 'EU · US' },
      { logo: 'AWS', label: 'AWS', sub: 'your account' },
      { logo: 'Google Cloud', label: 'Google Cloud', sub: 'your project' },
      { logo: 'Azure', label: 'Azure', sub: 'your tenant' },
      { mark: <Server size={52} color={color.ink} />, label: 'Your servers', sub: 'bare metal · on-prem' },
    ],
  },
  // The voice-over (vo.txt), phrase by phrase; each part's headline says its phrase, so none is captioned.
  say: { people: 'Your people and their roles.', brand: 'Your brand, on every page.', cloud: 'On our cloud or yours.' },
}

// The teaser's quick cuts: Fernhill's members, then its roles on Orders; the four organizations' marks beside Fernhill's
// page and Juniper's sign-in; where it runs.
export default function yours(_: BeatProps): Part[] {
  const keep = sec(3.2)
  // The organization page at 1.5x, cut above the table's last row.
  const page = { x: 40, y: 330, w: 1700 }
  const wide = { x: layout.margin, y: 260, w: layout.W - layout.margin * 2, h: 640 }
  const tw = 300, gap = 36, tx = (layout.W - (copy.cloud.targets.length * tw + (copy.cloud.targets.length - 1) * gap)) / 2
  return [
    {
      len: keep + hold(0.4), keep: keep + hold(0.4), enter: 'cut', exit: 'cut', say: [{ at: 0, say: copy.say.people, caption: false }],
      el: (
        <AbsoluteFill>
          <Headline lines={[copy.people.headline.join(' ')]} x={layout.margin} y={70} w={layout.W - layout.margin * 2} size={type.sizes.sideHeadline * 0.9} at={0} />
          <Panel src="hero" from={copy.people.members} to={copy.people.members} view={page} box={wide} title={copy.people.title} at={0} out={sec(copy.people.at)} rise={[0, 40]} />
          <Panel src="hero" from={copy.people.roles - copy.people.at} to={copy.people.roles + 1.5} view={page} box={wide} title={copy.people.title} at={sec(copy.people.at)} rise={[0, 0]} />
        </AbsoluteFill>
      ),
    },
    {
      len: keep + hold(0.6), keep: keep + hold(0.6), enter: 'cut', exit: 'cut', say: [{ at: 0, say: copy.say.brand, caption: false }],
      el: (
        <AbsoluteFill>
          <Headline lines={copy.brand.headline} x={layout.margin} y={110} w={560} size={type.sizes.sideHeadline} at={0} />
          {copy.pages.map((p, i) => (
            <Panel key={p.t} src="hero" from={p.t} to={p.t} view={p.view} box={{ x: 760, y: 170, w: 1064, h: 598 }} at={i * hold(1.8)} out={i ? undefined : hold(1.8)} rise={[0, 30]} />
          ))}
          {/* The four organizations' marks dealt fast, collapsing into one: yours. */}
          <div style={{ ...card, position: 'absolute', left: layout.margin, top: 420, width: 520, height: 230, padding: 0, overflow: 'hidden' }}>
            <Inset x={260 - layout.W / 2} y={115 - layout.H / 2} scale={1}>
              <LogoCollapse images={copy.brand.orgs.map(([id, b]) => markSrc(id, b)).join('|')} holds="30,30,30,30" sizes="0.6x0.6,0.52x0.52,0.46x0.46,0.4x0.4" mark={markSrc('juniper', juniper)} wordmark="Yours" accent={color.accent} theme={clear} fontFamily={font.display} />
            </Inset>
          </div>
        </AbsoluteFill>
      ),
    },
    {
      len: keep, keep, enter: 'cut', exit: 'cut', say: [{ at: 0, say: copy.say.cloud, caption: false }],
      el: (
        <AbsoluteFill>
          <Headline lines={copy.cloud.headline} x={layout.margin} y={230} w={layout.W - layout.margin * 2} align="center" size={type.sizes.headline} at={0} />
          {copy.cloud.targets.map((g, i) => (
            <Target key={g.label} x={tx + i * (tw + gap)} y={560} w={tw} at={hold(0.3) + i * hold(0.1)} lit={hold(0.9) + i * hold(0.3)} label={g.label} sub={g.sub}
              mark={g.logo ? <Logo name={g.logo} size={56} img={Img} /> : g.mark} badge={null} />
          ))}
        </AbsoluteFill>
      ),
    },
  ]
}
