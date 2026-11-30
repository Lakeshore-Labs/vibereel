import { AbsoluteFill } from 'remotion'
import { Headline, OV, Panel, Shot, atRec, shotLen, type BeatProps, type Part } from '../../src/parts'
import { hold, layout, sec, type } from '../../src/theme'

// Recording seconds (public/developers/events.json): the clone typed from the start, build 1.5, run 3.4 (the app
// pane from 4.7), Claude Code 5.3, the change 8.8, built 10.5, the Reason column shown 11.7.
const copy = {
  eyebrow: 'Developers',
  headline: ["It's just", '*code.*'],
  headline2: ['Keep building,', 'with *Claude Code.*'],
  shown: { title: 'A Reason column', t: 11.75 },
  // The voice-over (vo.txt), phrase by phrase, on the picture it names.
  say: { code: "For developers, it's just code:", clone: 'clone it,', build: 'build it with Go,', claude: 'keep building with Claude Code over MCP.' },
}

// The repository cloned, built with Go and run locally; then Claude Code, connected over MCP, adds refundReason:
// the Go file in the editor, the build passing, and the local Refunds page gaining a Reason column.
export default function developers({ recorded }: BeatProps): Part[] {
  const a = { from: 0, to: 5.2 }
  const b = { from: 5.2, to: 15.4 }
  const at = atRec(a.from), bt = atRec(b.from)
  const shot = { x: 640, y: 175, w: 1184 }
  return [
    {
      len: sec(a.to - a.from) + OV, enter: 'fade', exit: 'collapse', caption: true, keep: true,
      say: [{ at: 0, say: copy.say.code }, { at: at(0.5), say: copy.say.clone }, { at: at(1.5), say: copy.say.build }],
      el: (
        <AbsoluteFill>
          <Headline lines={copy.headline} eyebrow={copy.eyebrow} x={layout.margin} y={110} w={500} size={type.sizes.sideHeadline * 0.8} at={hold(0.2)} />
          <Shot id="developers" rec={recorded} {...a} box={shot} tilt={[2, -4]} tiltTo={[1, -2]}
            cam={[{ t: 0.5, zoom: 1.6, x: 0.27, y: 0.2 }, { t: 2.4, zoom: 1.6, x: 0.27, y: 0.3 }, { t: 4.8, zoom: 1.15, x: 0.5, y: 0.5 }]} />
        </AbsoluteFill>
      ),
    },
    {
      // Ends a second after the Reason column is shown.
      len: shotLen(b.from, b.to), enter: 'collapse', exit: 'zoom', caption: true, keep: sec(13.0 - b.from), say: [{ at: bt(5.3), say: copy.say.claude }],
      el: (
        <AbsoluteFill>
          <Headline lines={copy.headline2} x={layout.margin} y={110} w={540} size={type.sizes.sideHeadline * 0.7} at={hold(0.2)} />
          <Shot id="developers" rec={recorded} {...b} box={shot} tilt={[2, -4]} tiltTo={[1, -2]}
            cam={[{ t: b.from, zoom: 1.15, x: 0.5, y: 0.5 }, { t: 6.0, zoom: 1.6, x: 0.27, y: 0.6 }, { t: 8.9, zoom: 1.3, x: 0.62, y: 0.4 }, { t: 11.3, zoom: 1.2, x: 0.6, y: 0.6 }]} />
          {/* The new REASON column alone, lifted out 1.5x. */}
          <Panel src="developers" {...b} view={{ x: 1428, y: 676, w: 274 }} box={{ x: layout.margin, y: 400, w: 420, h: 325 }} title={copy.shown.title} at={bt(copy.shown.t)} rise={[900, 300]} ring />
        </AbsoluteFill>
      ),
    },
  ]
}
