import { AbsoluteFill } from 'remotion'
import { ArrowRight, Globe } from 'lucide-react'
import { Chip, Headline, Panel, Pop, Shot, SwapLabel, atRec, shotLen, type BeatProps, type Part } from '../../src/parts'
import { hold, layout, sec, type } from '../../src/theme'
import { datasets } from '../../data'

const { meridian: m, northwind: n } = datasets

const copy = {
  eyebrow: '02 · Your brand',
  headline: ['Your brand.', 'On *everything.*'],
  name: 'Name and logo',
  addresses: "Each app's own address",
  domain: { label: `incidents.${m.org.domain}`, to: `incidents.${n.org.domain}`, sub: "each app's own address" },
  colours: 'Colours',
  signIn: 'Sign-in page',
  email: 'Every email',
  desktop: `os.${n.org.domain}`,
  reskin: { label: n.org.name, sub: 'one click · everything re-skins' },
  // The voice-over (vo.txt), phrase by phrase, on the picture it names.
  say: { settings: 'Your name, logo and domain:', desktop: 'on the desktop, every app,', rest: 'the sign-in page and every email.' },
}

// The recording's regions, in its CSS px: the Organization window's settings side (its live preview runs an org
// that already has Refunds, so the desktop preview stays out of frame), the Name and logo card, the app addresses,
// the palette, and the preview pane on its Sign-in and Email tabs.
const r = {
  window: { x: 120, y: 70, w: 900 },
  name: { x: 376, y: 537, w: 628 },
  addresses: { x: 376, y: 740, w: 628 },
  palette: { x: 376, y: 293, w: 628 },
  preview: { x: 1032, y: 336, w: 726 },
}
// The window, small on the right; each lift on the left is 1.4x its size in the window.
const win = { x: 1124, y: 300, w: 700, h: 506 }
const left = { x: layout.margin, y: 400, w: 700 }
const lift = (h: number) => ({ ...left, h: (h * left.w) / 628 })

// Organization → Branding: name and logo, the app addresses, colours, lifted out one at a time; one click and
// Meridian becomes Northwind Freight; the full Northwind desktop and an app at its own address; its sign-in and email.
export default function branding({ recorded }: BeatProps): Part[] {
  const a = { from: 1.0, to: 7.3 }
  const b = { from: 10.9, to: 13.0 }
  const c = { from: 18.8, to: 22.4 }
  const at = atRec(a.from)
  const bt = atRec(b.from)
  const ct = atRec(c.from)
  const head = <Headline lines={copy.headline} eyebrow={copy.eyebrow} x={left.x} y={110} w={left.w + 200} size={type.sizes.sideHeadline * 0.85} at={hold(0.2)} />
  return [
    {
      // Holds until the palette has been seen (Colours opens at 5.9s).
      len: shotLen(a.from, a.to), enter: 'zoom', exit: 'fade', caption: true, say: [{ at: at(1.6), say: copy.say.settings }], keep: sec(a.to - a.from),
      el: (
        <AbsoluteFill>
          {head}
          <Panel src="branding" {...a} view={r.window} box={win} />
          <Panel src="branding" {...a} to={3.5} view={r.name} box={lift(355)} title={copy.name} at={at(1.6)} out={at(3.5)} rise={[600, 0]} />
          <Panel src="branding" {...a} to={5.8} view={r.addresses} box={lift(175)} title={copy.addresses} at={at(3.8)} out={at(5.8)} rise={[600, 0]} />
          <Panel src="branding" {...a} view={r.palette} box={lift(395)} title={copy.colours} at={at(6.0)} rise={[600, 0]} />
        </AbsoluteFill>
      ),
    },
    {
      len: shotLen(b.from, b.to) - hold(1.2), enter: 'fade', exit: 'zoom', caption: true,
      el: (
        <AbsoluteFill>
          <Headline lines={copy.headline} eyebrow={copy.eyebrow} x={left.x} y={110} w={left.w + 200} size={type.sizes.sideHeadline * 0.85} at={-hold(2)} />
          <Panel src="branding" {...b} view={r.window} box={win} at={-hold(2)} />
          <Pop at={bt(11.65)} x={left.x} y={left.y + 40} from={[900, 500]}>
            <Chip icon={<ArrowRight size={26} />} accent label={copy.reskin.label} sub={copy.reskin.sub} />
          </Pop>
        </AbsoluteFill>
      ),
    },
    {
      // Holds until Incidents has opened at its own address (21.0s).
      len: shotLen(c.from, c.to), enter: 'zoom', exit: 'zoom', caption: true, say: copy.say.desktop, keep: sec(22.6 - c.from),
      el: (
        <AbsoluteFill>
          {head}
          <Shot id="branding" rec={recorded} {...c} box={{ x: 680, y: 230, w: 1144 }} tilt={[4, -8]} tiltTo={[2, -3]} />
          <Pop at={ct(21.0)} x={left.x} y={left.y + 40} from={[900, 500]}>
            {/* The address itself swaps, Meridian's for Northwind's, as the app opens at it. */}
            <Chip icon={<Globe size={24} />} size={22} label={<SwapLabel from={copy.domain.label} to={copy.domain.to} at={ct(21.0) + hold(0.6)} w={470} />} sub={copy.domain.sub} />
          </Pop>
        </AbsoluteFill>
      ),
    },
    {
      len: hold(4), enter: 'zoom', exit: 'zoom', caption: true, say: copy.say.rest,
      el: (
        <AbsoluteFill>
          <Panel src="branding" from={15.0} to={15.1} view={r.preview} box={{ x: 140, y: 180, w: 700, h: 582 }} title={copy.signIn} at={hold(0.1)} rise={[0, 200]} />
          <Panel src="branding" from={16.6} to={16.7} view={r.preview} box={{ x: 960, y: 180, w: 820, h: 497 }} title={copy.email} at={hold(0.6)} rise={[0, 200]} />
        </AbsoluteFill>
      ),
    },
  ]
}
