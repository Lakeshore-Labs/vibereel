import { AbsoluteFill } from 'remotion'
import { ArrowRightLeft, Database, Package, Palette, Store } from 'lucide-react'
import { Chip, Headline, Panel, Pop, Shot, SwapLabel, atRec, type BeatProps, type Part } from '../../src/parts'
import { hold, layout, sec, type } from '../../src/theme'
import { datasets } from '../../data'

const d = datasets.meridian
const n = datasets.northwind

const copy = {
  eyebrow: '12 · Portable',
  headline: ['Every app is', '*portable.*'],
  package: { label: 'Source + migrations, no data', sub: '14 operations · 0 rows of data', t: 0.9 },
  moved: { label: `${d.org.name} → ${n.org.name}`, sub: 'exported as a package', t: 2.2 },
  store: { label: `${d.org.name} Apps`, sub: 'your own app store', t: 5.2 },
  empty: { label: 'Arrives empty', sub: `no rows from ${d.org.name}`, t: 6.4 },
  live: { label: `Installed in ${n.org.name.split(' ')[0]}'s brand`, sub: 'its own Stripe, its own people' },
  headline2: ['Installed,', '*their brand.*'],
  // The voice-over (vo.txt), phrase by phrase, on the picture it names.
  say: { portable: 'Every app is portable.', export: 'Export it,', install: 'install it in another organization,', store: 'or offer it in your own app store.' },
}

// Refunds exported as a package (source and migrations, no data), flown from Meridian to Northwind, found on
// Meridian's store, installing, arriving empty; then open in Northwind's brand, its queue empty.
export default function install({ recorded }: BeatProps): Part[] {
  const a = { from: 0, to: 7.3 }
  const b = { from: 10.45, to: 13.2 }
  const at = atRec(a.from)
  const shot = { x: 600, y: 180, w: 1224 }
  return [
    {
      len: sec(a.to - a.from) + hold(0.5), enter: 'whip', exit: 'zoom', caption: true, keep: true,
      say: [{ at: sec(0.5), say: copy.say.portable }, { at: at(1.5), say: copy.say.export }, { at: at(copy.moved.t), say: copy.say.install }, { at: at(copy.store.t - 0.3), say: copy.say.store }],
      el: (
        <AbsoluteFill>
          <Headline lines={copy.headline} eyebrow={copy.eyebrow} x={layout.margin} y={110} w={480} size={type.sizes.sideHeadline * 0.8} at={hold(0.2)} />
          {/* The package opens pushed in, clear of the dock; the travelling package pushed in 2x and followed; the store 1.2x, whole cards */}
          <Shot id="install" rec={recorded} {...a} box={shot} tilt={[3, -5]} tiltTo={[1, -2]} 
            cam={[{ t: 0, zoom: 1.27, x: 0.492, y: 0.5 }, { t: 1.9, zoom: 1 }, { t: 2.7, zoom: 2, x: 0.32, y: 0.6, d: 0.6 }, { t: 3.3, x: 0.74, y: 0.6, d: 1.3 }, { t: 4.9, zoom: 1.2, x: 0.5, y: 0.5 }, { t: 7.3, zoom: 1.18, x: 0.4985, y: 0.5 }]} />
          <Pop at={at(copy.package.t)} x={layout.margin} y={400} from={[900, 600]}><Chip icon={<Package size={24} />} label={copy.package.label} sub={copy.package.sub} size={22} /></Pop>
          <Pop at={at(copy.moved.t)} x={layout.margin} y={520} from={[1100, 500]}><Chip icon={<ArrowRightLeft size={24} />} label={<SwapLabel from={d.org.name} to={n.org.name} at={at(copy.moved.t) + hold(0.7)} w={300} size={22} />} sub={copy.moved.sub} size={22} /></Pop>
          <Pop at={at(copy.store.t)} x={layout.margin} y={640} from={[900, 400]}><Chip icon={<Store size={24} />} label={copy.store.label} sub={copy.store.sub} size={22} /></Pop>
          <Pop at={at(copy.empty.t)} x={layout.margin} y={760} from={[1500, 500]}><Chip icon={<Database size={24} />} accent label={copy.empty.label} sub={copy.empty.sub} size={22} /></Pop>
        </AbsoluteFill>
      ),
    },
    {
      // About two seconds past the line's end, no longer.
      len: hold(3.2), enter: 'zoom', exit: 'collapse', caption: true, keep: true,
      el: (
        <AbsoluteFill>
          <Headline lines={copy.headline2} x={layout.margin} y={130} w={480} size={type.sizes.sideHeadline * 0.8} at={hold(0.2)} />
          <Shot id="install" rec={recorded} {...b} box={shot} tilt={[3, -5]} tiltTo={[1, -2]} cam={[{ t: b.from, zoom: 1.3, x: 0.47, y: 0.48 }]} />
          <Panel src="install" {...b} view={{ x: 128, y: 118, w: 181 }} box={{ x: layout.margin, y: 380, w: 420, h: 310 }} at={hold(0.5)} rise={[300, 0]} ring />
          <Pop at={hold(0.9)} x={layout.margin} y={740} from={[900, 500]}><Chip icon={<Palette size={24} />} label={copy.live.label} sub={copy.live.sub} size={22} accent /></Pop>
        </AbsoluteFill>
      ),
    },
  ]
}
