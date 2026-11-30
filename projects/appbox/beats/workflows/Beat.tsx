import { AbsoluteFill } from 'remotion'
import { Count, Eyebrow, Headline, Shot, shotLen, type BeatProps, type Part } from '../../src/parts'
import { StatusCycle } from '@lakeshore-labs/video-vibe/components/status-cycle'
import { color, font, hold, layout, radius, sec, titleHold, type } from '../../src/theme'
import { datasets } from '../../data'
import { problem } from '../../data/meridian'

const d = datasets.meridian

const copy = {
  prefix: 'Refund',
  statuses: ['Requested', 'Risk checked', 'Fraud checked', 'Approved', 'Refunded'],
  eyebrow: '07 · Behind the scenes',
  headline: ['Around the *clock.*'],
  url: `refunds.${d.org.domain}/workflows`,
  // The voice-over (vo.txt), phrase by phrase, on the picture it names.
  // The loop the problem opened, closed: its counter, down to nothing.
  waiting: { eyebrow: `${d.org.name} · Finance`, label: 'Refunds waiting:' },
  say: { status: 'Behind it, a workflow runs every refund,', clock: 'around the clock.' },
}

// A refund's statuses roll by; then the run on its own page, the camera pushed in on the graph as it runs;
// then the problem's count of refunds waiting, run down to 0.
export default function workflows({ recorded }: BeatProps): Part[] {
  const s = { from: 1.0, to: 7.0 }
  return [
    {
      len: titleHold(copy.prefix, ...copy.statuses), enter: 'rise', exit: 'zoom', caption: true, say: copy.say.status,
      el: <StatusCycle prefix={copy.prefix} statuses={copy.statuses} chips={[]} fieldColor="transparent" pageColor="transparent" pillColor={color.accent} pillLabelColor={color.onAccent} prefixColor={color.ink} chipFills={[color.surface]} chipTextColor={color.ink} chipBorderColor={color.line} pillRadius={radius.card} chipRadius={radius.card} fontFamily={font.display} fontWeight={800} statusHold={hold(0.6)} introFrames={hold(0.5)} chipStagger={hold(0.2)} />,
    },
    {
      // Holds until the refund is issued at the end of the graph.
      len: shotLen(s.from, s.to), enter: 'zoom', exit: 'zoom', origin: '50% 62%', caption: true, say: [{ at: 0, say: copy.say.clock, caption: false }], keep: sec(s.to - s.from + 0.4),
      el: (
        <AbsoluteFill>
          <Headline lines={copy.headline} eyebrow={copy.eyebrow} x={layout.margin} y={50} w={layout.W - layout.margin * 2} align="center" size={type.sizes.sideHeadline * 0.8} at={hold(0.2)} />
          <Shot id="workflows" rec={recorded} {...s} box={{ x: 260, y: 200, w: 1400 }} tilt={[6, 0]} tiltTo={[2, 0]} url={copy.url}
            cam={[{ t: 1.0, zoom: 1.45, x: 0.3, y: 0.42 }, { t: 3.4, zoom: 1.3, x: 0.4, y: 0.5, d: 1.6 }]} />
        </AbsoluteFill>
      ),
    },
    {
      len: hold(2.8), enter: 'zoom', exit: 'zoom',
      el: (
        <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center', flexDirection: 'column' }}>
          <Eyebrow text={copy.waiting.eyebrow} at={hold(0.1)} />
          <div style={{ ...type.title, fontSize: type.sizes.title * 0.8, marginTop: 30, display: 'flex', gap: 40, alignItems: 'baseline' }}>
            <span>{copy.waiting.label}</span>
            <span style={{ color: color.accent, minWidth: 180, textAlign: 'left' }}><Count a={problem.count} b={0} at={hold(0.4)} dur={hold(1.2)} /></span>
          </div>
        </AbsoluteFill>
      ),
    },
  ]
}
