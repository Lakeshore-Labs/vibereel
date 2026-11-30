import { AbsoluteFill, Sequence } from 'remotion'
import { TextHighlight } from '@lakeshore-labs/video-vibe/components/text-highlight'
import { Headline, OV, Panel, Shot, atRec, shotLen, type BeatProps, type Part } from '../../src/parts'
import { clear, color, font, hold, layout, sec, type } from '../../src/theme'
import { datasets } from '../../data'

const d = datasets.meridian

// Recording seconds (public/record/events.json); the export at 10.8 is left out.
const copy = {
  eyebrow: 'On the record',
  headline: ['Nothing goes', '*unseen.*'],
  headline2: ['Every call,', '*priced.*'],
  url: `${d.org.domain}/record`,
  as: { title: 'Who acted, as whom', t: 3.7 },
  created: { title: 'What it touched', t: 6.9 },
  cost: { t: 8.5 },
  // The voice-over (vo.txt), phrase by phrase, on the picture it names.
  say: { unseen: 'Nothing goes unseen:', who: 'who acted, as whom,', touched: 'what it touched,', cost: 'and what each model call cost.' },
}

// The record filtered to Refunds Desk, the Acme $480 turn opened: who acted and as whom; then its steps, the refund
// it created, and each model call's cost summed to the total.
export default function record({ recorded }: BeatProps): Part[] {
  const a = { from: 0, to: 5.0 }
  const b = { from: 5.0, to: 10.7 }
  const at = atRec(a.from), bt = atRec(b.from)
  const shot = { x: 640, y: 140, w: 1150 }
  return [
    {
      len: sec(a.to - a.from) + OV, enter: 'fade', exit: 'collapse', caption: true, keep: true,
      say: [{ at: 0, say: copy.say.unseen }, { at: at(copy.as.t - 0.4), say: copy.say.who }],
      el: (
        <AbsoluteFill>
          <Headline lines={copy.headline} eyebrow={copy.eyebrow} x={layout.margin} y={110} w={480} size={type.sizes.sideHeadline * 0.8} at={hold(0.2)} />
          <Shot id="record" rec={recorded} {...a} box={shot} tilt={[2, -4]} tiltTo={[1, -2]} url={copy.url}
            cam={[{ t: 1.0, zoom: 1.7, x: 0.25, y: 0.2 }, { t: 3.4, zoom: 1.6, x: 0.75, y: 0.27 }]} />
          {/* "Refunds Desk as Dana Okafor", lifted out 2x. */}
          {/* Who acted, and the part that matters underlined: as whom. */}
          <Sequence from={at(copy.as.t) + hold(0.3)} layout="none">
            <div style={{ position: 'absolute', left: layout.margin, top: 540, width: 532, height: 80 }}>
              <TextHighlight before="Who acted, " highlight="as whom." preset="underline" accentColor={color.accent} baseColor={color.ink} highlightedTextColor={color.ink} fontFamily={font.display} fontSize={44} fontWeight={800} theme={clear} startAt={hold(0.3)} />
            </div>
          </Sequence>
          <Panel src="record" {...a} view={{ x: 1058, y: 290, w: 266 }} box={{ x: layout.margin, y: 420, w: 532, h: 76 }} title={copy.as.title} at={at(copy.as.t)} rise={[900, 0]} ring />
        </AbsoluteFill>
      ),
    },
    {
      len: shotLen(b.from, b.to), enter: 'collapse', exit: 'zoom', caption: true, keep: sec(b.to - b.from + 2.0),
      say: [{ at: bt(copy.created.t - 0.4), say: copy.say.touched }, { at: bt(copy.cost.t - 0.4), say: copy.say.cost }],
      el: (
        <AbsoluteFill>
          <Headline lines={copy.headline2} x={layout.margin} y={110} w={480} size={type.sizes.sideHeadline * 0.8} at={hold(0.2)} />
          <Shot id="record" rec={recorded} {...b} box={shot} tilt={[2, -4]} tiltTo={[1, -2]} url={copy.url}
            cam={[{ t: b.from, zoom: 1.6, x: 0.75, y: 0.27 }, { t: 5.3, zoom: 1.6, x: 0.76, y: 0.68 }, { t: 8.2, zoom: 1.3, x: 0.62, y: 0.62 }]} />
          {/* The refund it created: the step's TOUCHED row, lifted out 2x. */}
          <Panel src="record" {...b} to={8.0} view={{ x: 1110, y: 950, w: 270 }} box={{ x: layout.margin, y: 400, w: 540, h: 88 }} title={copy.created.title} at={bt(copy.created.t)} out={bt(copy.cost.t - 0.3)} rise={[900, 400]} ring />
          {/* The turn's total, summed by model call: that row alone, lifted out. */}
          <Panel src="record" {...b} view={{ x: 1060, y: 925, w: 760 }} box={{ x: layout.margin, y: 330, w: 900, h: 69 }} at={bt(copy.cost.t)} rise={[600, 400]} ring />
        </AbsoluteFill>
      ),
    },
  ]
}
