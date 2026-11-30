import { AbsoluteFill } from 'remotion'
import { Headline, Panel, Shot, atRec, shotLen, type BeatProps, type Part } from '../../src/parts'
import { TextSelect } from '@lakeshore-labs/video-vibe/components/text-select'
import { clear, color, font, hold, layout, sec, titleHold, type } from '../../src/theme'
import { datasets } from '../../data'

const d = datasets.meridian
const dana = d.people.approver
const first = dana.name.split(' ')[0]

const copy = {
  eyebrow: '05 · Ask',
  title: [`So ${first} didn't`, 'file a *ticket.*'],
  // The standalone line (vo.standalone.txt) introduces her, for versions that open on this beat.
  standalone: { eyebrow: `${d.org.name} · Finance`, title: [`${first} runs Finance.`, "She didn't file a *ticket.*"] },
  headline: ['She', '*asked.*'],
  url: `${d.org.domain}/assistant`,
  prompt: `${dana.name} · Finance`,
  // The voice-over (vo.txt), phrase by phrase, on the picture it names.
  say: { title: `So ${first} didn't file a ticket.`, asked: 'She asked.' },
  standaloneSay: { title: `${first} runs Finance. She didn't file a ticket.`, asked: 'She asked.' },
}

// No ticket: Dana types what she needs to the assistant in the Builder, and it starts planning. The build is `built`.
export default function ask({ beat, recorded }: BeatProps): Part[] {
  const alone = beat.variant === 'standalone'
  const say = alone ? copy.standaloneSay : copy.say
  const title = alone ? copy.standalone.title : copy.title
  const s = { from: 0, to: 2.0 }
  const at = atRec(s.from)
  return [
    // The line writes itself a word at a time, comes forward and is selected: the ticket she never filed.
    {
      len: titleHold(...title), enter: 'zoom', exit: 'fade', say: say.title,
      el: <TextSelect headline={title.join(' ').replace(/\*/g, '')} fontSize={alone ? 16 : 22} fontWeight={800} accentColor={color.accent} fontFamily={font.display} theme={clear} wordGap={0.22} wordStagger={0.16} cutAt={1.25} selectAt={1.75} zoom={1.7} />,
    },
    {
      // Holds on the assistant planning about 2s, no longer. Its headline says the line, so it is not captioned.
      len: shotLen(s.from, s.to), enter: 'zoom', exit: 'rise', say: say.asked, keep: sec(3.2),
      el: (
        <AbsoluteFill>
          <Headline lines={copy.headline} x={layout.margin} y={130} w={440} size={type.sizes.headline} at={hold(0.2)} />
          <Shot id="ask" rec={recorded} {...s} box={{ x: 900, y: 220, w: 924 }} tilt={[3, -5]} tiltTo={[1, -2]} glow={[0.6, s.to + 2]} url={copy.url}
            cam={[{ t: 1.0, zoom: 1.8, x: 0.5, y: 0.25 }]} />
          {/* Her request, lifted out of the page, about 1.65 times its size there, clear of the window. */}
          <Panel src="ask" {...s} view={{ x: 683, y: 92, w: 575 }} box={{ x: layout.margin, y: 480, w: 760, h: 100 }} title={copy.prompt} at={at(0.9)} rise={[-300, 0]} ring />
        </AbsoluteFill>
      ),
    },
  ]
}
