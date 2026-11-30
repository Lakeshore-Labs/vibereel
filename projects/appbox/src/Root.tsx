import { Composition, Sequence, staticFile } from 'remotion'
import { FPS, beats, length } from './beats'
import { Backdrop, FontGate, OV, Parts, timeline } from './Scene'
import { Hero, heroLength, heroMarks } from './Hero'
import { Music } from './parts'
import { versions } from './versions'
import { SnapCnUIProvider } from '@lakeshore-labs/video-vibe/theme'
import { hold, layout, mode, output, sec, snap, sound } from './theme'
import { createFilm, readAsset, studio, type Props, type Recs, type Word } from '@lakeshore-labs/video-vibe/film'
import { voiceFiles } from '@lakeshore-labs/video-vibe/voice-files'
export type { Props } from '@lakeshore-labs/video-vibe/film'
export const { lists, pick, metadata } = createFilm({ beats, versions, fps: FPS, overlap: OV, musicTail: sound.tail, length })

// Beats overlap by OV: the outgoing beat's exit and the incoming beat's entrance play together. Every part lays
// out in the design space (layout.W x layout.H); the stage scales it to the output size.
export const Video = ({ version, recs, voices, music }: Props) => {
  const list = lists[version]
  const lens = list.map((b, i) => length(b, voices[i]))
  const starts = list.map((_, i) => lens.slice(0, i).reduce((n, l) => n + l - OV, 0))
  const beatsAt = list.map((b, i) => timeline(b.parts({ beat: b, recs, recorded: recs[b.id] }), b.line, voices[i]))
  // The music ducks under each phrase as it plays; a beat's cue hears its neighbours' phrases in the overlap.
  const voiced = beatsAt.flatMap((t, i) => t.slices.filter((s) => !s.est).map((s) => [starts[i] + s.from, starts[i] + s.from + sec(s.b - s.a)] as [number, number]))
  const last = list.length - 1
  const k = output.width / layout.W
  return (
    <SnapCnUIProvider theme={snap} mode={mode}>
      <Sequence width={layout.W} height={layout.H} style={{ width: layout.W, height: layout.H, transform: `scale(${k})`, transformOrigin: '0 0' }}>
        <Backdrop />
        <FontGate>
          {list.map((b, i) => {
            return (
              <Sequence key={`${i}-${b.id}`} from={starts[i]} durationInFrames={lens[i]}>
                <Parts parts={beatsAt[i].parts} line={b.line} slices={beatsAt[i].slices} voice={voices[i] ? staticFile(voiceFiles(b.id, b.variant).audio) : undefined} />
              </Sequence>
            )
          })}
        </FontGate>
      </Sequence>
      {list.map((b, i) => music[i] && (
        <Sequence key={`${i}-${b.id}`} from={starts[i]} durationInFrames={lens[i]}>
          <Music file={music[i]} voiced={voiced.map(([a, z]) => [a - starts[i], z - starts[i]])} len={lens[i]} fadeIn={i ? OV : 0} fadeOut={i < last ? OV : hold(sound.fadeOut)} />
        </Sequence>
      ))}
    </SnapCnUIProvider>
  )
}

export const Root = () => (
  <>
    {Object.keys(lists).map((name) => (
      <Composition
        key={name}
        id={name}
        component={Video}
        defaultProps={{ version: name, recs: {} as Recs, voices: [] as (Word[] | null)[], music: [] as (string | null)[] }}
        calculateMetadata={({ props }) => metadata(props)}
        durationInFrames={1}
        fps={FPS}
        width={output.width}
        height={output.height}
      />
    ))}
    {/* The site's hero loop: in no version. */}
    <Composition id="hero" component={Hero} defaultProps={{ marks: {} }} calculateMetadata={async () => ({ props: heroMarks(studio('hero/events.json') ? await readAsset('hero/events.json') : null) })} durationInFrames={heroLength} fps={FPS} width={output.width} height={output.height} />
  </>
)
