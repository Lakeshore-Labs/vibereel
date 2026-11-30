import { AbsoluteFill } from 'remotion'
import { AppWindow } from 'lucide-react'
import { Chip, Headline, Panel, Pop, Shot, atRec, shotLen, type BeatProps, type Part } from '../../src/parts'
import { layout, sec, type } from '../../src/theme'
import tidewell from '../../brands/tidewell.json'

const copy = {
  headline: ['Change the software', 'by *asking.*'],
  // In the hero recording (beats/hero): Tidewell's request to the Builder, its window closed (8.74s), Outages landed (9.2s).
  // The request, lifted out and held to read until the window closes.
  request: { title: `${tidewell.domain}/assistant · the request`, out: 3.6 },
  landed: { label: 'Outages · built', sub: `one request · ${tidewell.name}`, t: 9.25, card: 'Its live card, on the desktop' },
  // The voice-over (vo.txt), phrase by phrase, on the picture it names.
  say: { asking: 'Change the software by asking:', built: 'one request, and the app is built.' },
}

// The teaser's ask: Tidewell's request, lifted out to read, then the desktop where Outages lands.
export default function change({ recorded }: BeatProps): Part[] {
  const s = { from: 6.0, to: 9.9 }
  const at = atRec(s.from)
  return [
    {
      len: shotLen(s.from, s.to), enter: 'cut', exit: 'cut', caption: true, keep: sec(s.to - s.from + 0.6),
      say: [{ at: 0, say: copy.say.asking, caption: false }, { at: sec(copy.request.out + 0.1), say: copy.say.built }],
      el: (
        <AbsoluteFill>
          <Headline lines={copy.headline} x={layout.margin} y={110} w={560} size={type.sizes.sideHeadline} at={0} />
          <Shot id="hero" rec={recorded} {...s} box={{ x: 640, y: 150, w: 1200 }} tilt={[3, -4]} tiltTo={[1, -2]} cursor={false}
          />
          <Panel src="hero" from={s.from} to={6.5} view={{ x: 660, y: 180, w: 640 }} box={{ x: 640, y: 860, w: 1200, h: 170 }} title={copy.request.title} at={0} out={sec(copy.request.out)} rise={[0, 40]} ring />
          {/* The new app's live card, lifted out as it lands. */}
          <Panel src="hero" {...s} view={{ x: 1100, y: 470, w: 520 }} box={{ x: layout.margin, y: 660, w: 440, h: 300 }} title={copy.landed.card} at={at(copy.landed.t) + sec(0.2)} rise={[0, 120]} ring />
          <Pop at={at(copy.landed.t)} x={layout.margin} y={520} from={[1300, 480]}>
            <Chip icon={<AppWindow size={26} />} tint={tidewell.palette.primary} label={copy.landed.label} sub={copy.landed.sub} />
          </Pop>
        </AbsoluteFill>
      ),
    },
  ]
}
