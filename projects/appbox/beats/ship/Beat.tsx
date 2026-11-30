import { AbsoluteFill } from 'remotion'
import { Globe, ToggleRight, Users } from 'lucide-react'
import { Chip, Eyebrow, Panel, Pop, Shot, atRec, shotLen, type BeatProps, type Part } from '../../src/parts'
import { WordFlip } from '@lakeshore-labs/video-vibe/components/word-flip'
import { clear, color, font, hold, layout, titleHold, type } from '../../src/theme'
import { datasets } from '../../data'

const d = datasets.meridian
const address = `refunds.${d.org.domain}`
const title = (id: string) => d.applications.apps.find((a) => a.name === id)?.title ?? id

const copy = {
  eyebrow: `11 · ${d.org.name}, now shipping`,
  title: ['*Refunds*', 'is a product.'],
  // Any app: the slot flips through Meridian's apps and lands on Refunds.
  flip: { words: [title('incidents'), title('hiring'), 'Refunds'], suffix: 'is a product.' },
  // The share page is Meridian's own (internal); the product's address shows only on the customer's sign-in.
  url: `${d.org.domain}/applications`,
  publish: { label: 'Publish as a product', sub: 'its own address, your name', t: 1.4 },
  guests: { label: `${d.applications.guests} customers`, sub: 'sign in as guests, under your brand', t: 3.2 },
  signIn: `Its sign-in, at ${address}`,
  // Said once, on the first page a customer opens.
  page: { label: 'Every page has its own address', sub: 'open it anywhere, share the link' },
  // The voice-over (vo.txt), phrase by phrase, on the picture it names.
  say: { title: 'Any app can become your product:', share: 'your address, your name,', signIn: 'something your customers sign in to.' },
}

// Refunds announced as a product; the share page that publishes it; its sign-in, lifted out large.
export default function ship({ recorded }: BeatProps): Part[] {
  const s = { from: 0, to: 4.6 }
  const at = atRec(s.from)
  return [
    { len: titleHold(...copy.title), enter: 'collapse', exit: 'zoom', say: copy.say.title, el: (
      <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center' }}>
        <WordFlip prefix="" words={copy.flip.words} suffix={copy.flip.suffix} gradient={[color.accent, color.accent]} cps={30} typeStart={hold(0.2)} pause={hold(0.25)} cycle={hold(0.55)} loop={false} caret={false} fontFamily={font.display} fontSize={type.sizes.title * 0.8} fontWeight={900} color={color.ink} theme={clear} />
        <AbsoluteFill style={{ alignItems: 'center', paddingTop: 400 }}><Eyebrow text={copy.eyebrow} /></AbsoluteFill>
      </AbsoluteFill>
    ) },
    {
      // Holds until the guests chip has landed.
      len: shotLen(s.from, s.to), enter: 'zoom', exit: 'rise', caption: true, say: [{ at: at(copy.publish.t), say: copy.say.share }], keep: at(copy.guests.t) + hold(1.8),
      el: (
        <AbsoluteFill>
          <Shot id="ship" rec={recorded} {...s} box={{ x: 640, y: 150, w: 1184 }} tilt={[3, -5]} tiltTo={[1, -2]} url={copy.url}
            cam={[{ t: 1.0, zoom: 1.5, x: 0.66, y: 0.4 }, { t: 3.0, x: 0.66, y: 0.6, d: 1.2 }]} />
          <Pop at={at(copy.publish.t)} x={layout.margin} y={340} from={[900, 300]}><Chip icon={<ToggleRight size={26} />} accent label={copy.publish.label} sub={copy.publish.sub} size={22} /></Pop>
          <Pop at={at(copy.guests.t)} x={layout.margin} y={460} from={[900, 600]}><Chip icon={<Users size={26} />} label={copy.guests.label} sub={copy.guests.sub} size={22} /></Pop>
        </AbsoluteFill>
      ),
    },
    {
      len: hold(3.8), enter: 'rise', exit: 'whip', caption: true, say: copy.say.signIn,
      el: (
        <AbsoluteFill>
          {/* The sign-in preview's inside only, so no edge of the card around it shows. */}
          <Panel src="ship" from={s.to - 0.1} to={s.to} view={{ x: 1092, y: 490, w: 356 }} box={{ x: 760, y: 170, w: 960, h: 653 }} title={copy.signIn} at={hold(0.2)} />
          <Pop at={hold(0.7)} x={layout.margin} y={400} from={[700, 400]}><Chip icon={<Globe size={26} />} accent label={copy.page.label} sub={copy.page.sub} size={22} /></Pop>
        </AbsoluteFill>
      ),
    },
  ]
}
