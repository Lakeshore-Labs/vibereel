import { Freeze, Sequence } from 'remotion'
import { WordWheel } from '@lakeshore-labs/video-vibe/components/word-wheel'
import { clear, color, font, layout } from '../theme'

// A lead-in whose last word spins like a reel and stops (snapcn's word-wheel), once per stop: at `stops[k]` frames it
// rolls from the word before to `words[k]`. `x`, `y`: where the lead-in starts and its baseline sits; `size`: its type
// size; `clip`: the band [top, bottom] the column may show in.
export const Wheel = ({ headline, words, stops, x, y, size, clip }: { headline: string; words: string[]; stops: number[]; x: number; y: number; size: number; clip: [number, number] }) => {
  const k = size / ((30.63 * layout.H) / 354) // the scene's lead-in is 30.63 of its 354 rows tall
  const u = layout.H / 354
  const ox = (layout.W - 638 * u) / 2
  const rot = (i: number) => [...words.slice(i), ...words.slice(0, i)].join(', ')
  return (
    <div style={{ position: 'absolute', left: 0, top: clip[0], width: layout.W, height: clip[1] - clip[0], overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: x - (ox + 201.98 * u) * k, top: y - clip[0] - 183.8 * u * k, width: layout.W, height: layout.H, transform: `scale(${k})`, transformOrigin: '0 0' }}>
        {/* the first word holds; each stop after rolls one row, quickly, onto its word, in the accent */}
        <Sequence durationInFrames={stops[1] ?? undefined} layout="none"><Freeze frame={600}><WordWheel headline={headline} words={rot(0)} spin={words.length} theme={clear} fontFamily={font.display} fontWeight={800} wordColor={color.accent} /></Freeze></Sequence>
        {stops.slice(1).map((at, j) => {
          const i = j + 1
          return (
            <Sequence key={i} from={at} durationInFrames={i < stops.length - 1 ? stops[i + 1] - at : undefined} layout="none">
              <WordWheel headline={headline} words={rot(i - 1)} spin={1} speed={2.4} theme={clear} fontFamily={font.display} fontWeight={800} wordColor={color.accent} />
            </Sequence>
          )
        })}
      </div>
    </div>
  )
}
