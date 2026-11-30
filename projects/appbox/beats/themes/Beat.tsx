import { AbsoluteFill } from 'remotion'
import { Palette } from 'lucide-react'
import { Chip, Eyebrow, Gallery, Headline, Panel, Pop, Wheel, atRec, shotLen, type BeatProps, type Part } from '../../src/parts'
import { hold, layout, sec, type } from '../../src/theme'

const copy = {
  eyebrow: '03 · Shells and skins',
  headline: ['Seven shells.', 'One *OS.*'],
  wheel: 'Seven shells:',
  skins: ['Every app', 'wears the *skin.*'],
  dark: { label: 'Dark', t: 16.35 },
  palette: { label: 'Palettes, light and dark', sub: 'corners · density · fonts · wallpapers' },
  // The voice-over (vo.txt), phrase by phrase, on the picture it names.
  say: { shells: 'Seven shells,', palette: 'any palette.', skins: 'One OS that looks the way your company works.' },
}

// The shells in the order the recording steps through them; each still is cut from it (scripts/theme-stills.mjs),
// and the dark mode after them (public/themes/dark.png), so the gallery fills its last row.
const shells = ['Classic', 'Liquid', 'Ninety-five', 'HAL', 'Spine', 'Bar', 'Island']

// The Control Center steps through the shells while each one lands in the gallery; dark mode and a wallpaper land
// last; then the Appearance window re-skins every app.
export default function themes({ recorded }: BeatProps): Part[] {
  const a = { from: 2.3, to: 12.4 }
  const b = { from: 15.9, to: 19.6 }
  const c = { from: 22.9, to: 25.6 }
  const at = atRec(a.from)
  const bt = atRec(b.from)
  const when = (name: string) => recorded?.events.find((e) => e.name === name)?.t ?? 0
  const screen = { x: layout.margin, y: 290, w: 1100, h: 619 }
  // "Seven shells:" and a reel of their names, stopping on each as its tile lands; held on the last after.
  const head = (start: number, stops?: number[]) => (
    <>
      <Eyebrow text={copy.eyebrow} at={start} style={{ position: 'absolute', left: layout.margin, top: 90 }} />
      <Wheel headline={copy.wheel} words={stops ? shells : [shells.at(-1)!]} stops={stops ?? []} x={layout.margin} y={215} size={66} clip={[146, 236]} />
    </>
  )
  const tiles = shells.map((s) => ({ src: `themes/${s.toLowerCase()}.png`, label: s, at: s === 'Classic' ? hold(0.8) : at(when(s) + 0.5) }))
  const gallery = (items: typeof tiles) => <Gallery x={1290} y={100} w={534} cols={2} gap={18} items={items} />
  return [
    {
      // Holds until the last shell, Island, has landed (11.7s).
      len: shotLen(a.from, a.to), enter: 'zoom', exit: 'none', caption: true, say: copy.say.shells, keep: sec(a.to - a.from),
      el: (
        <AbsoluteFill>
          {head(hold(0.2), tiles.map((t) => t.at))}
          <Panel src="themes" {...a} view={{ x: 0, y: 0, w: layout.W }} box={screen} />
          {gallery(tiles)}
        </AbsoluteFill>
      ),
    },
    {
      // Holds through dark mode and its two wallpapers (17.7s, 19.1s).
      len: shotLen(b.from, b.to), enter: 'none', exit: 'zoom', caption: true, say: [{ at: bt(copy.dark.t), say: copy.say.palette }], keep: sec(19.5 - b.from),
      el: (
        <AbsoluteFill>
          {head(-hold(2))}
          <Panel src="themes" {...b} view={{ x: 0, y: 0, w: layout.W }} box={screen} at={-hold(2)} />
          {gallery([...tiles.map((t) => ({ ...t, at: -hold(2) })), { src: 'themes/dark.png', label: copy.dark.label, at: bt(copy.dark.t) + hold(0.3) }])}
        </AbsoluteFill>
      ),
    },
    {
      len: shotLen(c.from, c.to), enter: 'zoom', exit: 'zoom', caption: true, say: [{ at: hold(0.3), say: copy.say.skins }], keep: sec(25.5 - c.from),
      el: (
        <AbsoluteFill>
          <Headline lines={copy.skins} x={layout.margin} y={140} w={560} size={type.sizes.sideHeadline * 0.8} at={hold(0.2)} />
          {/* The Appearance window's options, up to the wallpaper "graphite" (the platform's own wallpapers after it stay out of frame). */}
          <Panel src="themes" {...c} view={{ x: 345, y: 121, w: 378 }} box={{ x: 1000, y: 160, w: 700, h: 666 }} />
          <Pop at={hold(0.8)} x={layout.margin} y={480} from={[800, 480]}><Chip icon={<Palette size={24} />} accent label={copy.palette.label} sub={copy.palette.sub} size={24} /></Pop>
        </AbsoluteFill>
      ),
    },
  ]
}
