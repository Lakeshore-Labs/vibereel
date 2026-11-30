import { AbsoluteFill } from 'remotion'
import { Eyebrow, Shot, type BeatProps, type Part } from './parts'
import { TextSwell } from '@lakeshore-labs/video-vibe/components/text-swell'
import { FPS, brandName, clear, color, font, hold, layout, sec, titleHold, type } from './theme'

const copy = {
  eyebrow: brandName,
  lines: ["Your company's own", '*operating system.*'],
  // The maker's one signature inside the film, besides the end card.
  signature: 'a film by appbox',
  // The voice-over (vo.txt), phrase by phrase, on the picture it names.
  say: { promise: "Your company's own operating system." },
}

// The opening: the promise, word by word, over two of the desktop's windows rising in depth (both while the
// Control Center is closed: the os recording's desktop, the themes recording's Island shell). The headline says the
// line, so it is not captioned.
export default function intro({ recs }: BeatProps): Part[] {
  const len = titleHold(...copy.lines) + hold(1.5)
  const w = 780
  return [
    {
      // Holds long enough to read the promise and the signature.
      len, enter: 'fade', exit: 'zoom', origin: '50% 72%', say: copy.say.promise, keep: sec(4.0),
      el: (
        <AbsoluteFill>
          <Shot id="os" rec={recs.os} from={0} to={len / FPS} box={{ x: layout.W / 2 - w - 40, y: 560, w }} tilt={[14, 14]} tiltTo={[8, 8]} cursor={false} enter={hold(0.6)} />
          <Shot id="themes" rec={recs.themes} from={12} to={13.45} box={{ x: layout.W / 2 + 40, y: 560, w }} tilt={[14, -14]} tiltTo={[8, -8]} cursor={false} enter={hold(0.9)} />
          {/* The promise swells forward word by word, the lead word first, and settles. */}
          <AbsoluteFill style={{ alignItems: 'center', paddingTop: 130 }}><Eyebrow text={copy.eyebrow} /></AbsoluteFill>
          <div style={{ position: 'absolute', left: 0, top: 170, width: layout.W, height: 260 }}>
            <TextSwell text={copy.lines.join(' ').replace(/\*/g, '')} fontSize={type.sizes.title * 0.62} fontWeight={800} color={color.ink} fontFamily={font.display} theme={clear} frontScale={1.08} wordStagger={6} />
          </div>
          <AbsoluteFill style={{ justifyContent: 'flex-end', alignItems: 'flex-end', padding: layout.margin * 0.5 }}>
            <Eyebrow text={copy.signature} at={hold(1.2)} size={type.sizes.eyebrow * 0.7} />
          </AbsoluteFill>
        </AbsoluteFill>
      ),
    },
  ]
}
