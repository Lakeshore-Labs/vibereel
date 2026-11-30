import { Fragment, useMemo, type ComponentType, type ReactNode } from 'react'
import { AbsoluteFill, Composition, Sequence, staticFile } from 'remotion'
import { createFilm, type Beat, type Props, type Recs, type Word } from './film'
import { SnapCnUIProvider } from './lib/snap-cn-ui/theme'
import { BrandFonts } from './brand-fonts'
import { Music } from './music'
import { Parts } from './scene'
import { defaultFilmStyle, FilmStyleContext, type FilmStyle } from './style'
import { voiceFiles } from './voice-files.mjs'

export type CompositionOptions = {
  beats: Record<string, Beat>
  versions: Record<string, string[]>
  style?: FilmStyle
  output?: { width: number; height: number }
  Background?: ComponentType
  Wrapper?: ComponentType<{ children: ReactNode }>
}

export function createComposition({ beats, versions, style = defaultFilmStyle,
  output = { width: style.layout.W, height: style.layout.H }, Background, Wrapper = Fragment }: CompositionOptions) {
  const { FPS, layout, motion: { OV }, hold, sound, timing } = style
  const resolve = (beat: Beat, recs: Recs, words?: Word[] | null) =>
    timing.timeline(beat.parts({ beat, recs, recorded: recs[beat.id] }), beat.line, words, beat.variant ? `${beat.id}:${beat.variant}` : beat.id)
  const measure = (beat: Beat, words: Word[] | null, recs: Recs) => {
    const { parts } = resolve(beat, recs, words)
    return { len: timing.partsLength(parts), partStarts: timing.starts(parts) }
  }
  const film = createFilm({ beats, versions, fps: FPS, overlap: OV, musicTail: sound.tail, measure })
  const scale = Math.min(output.width / layout.W, output.height / layout.H)

  const Video = ({ version, recs, voices, music }: Props) => {
    const list = film.lists[version]
    const scenes = useMemo(() => list.map((beat, i) => resolve(beat, recs, voices[i])), [list, recs, voices])
    const lengths = scenes.map(scene => ({ len: timing.partsLength(scene.parts) }))
    const starts = timing.starts(lengths)
    // Every spoken word, in frames of the film: a music cue ducks under the narration across its beat's edges too.
    const words = scenes.flatMap((scene, i) => timing.wordSpans(scene.slices).map(([a, b]): [number, number] => [starts[i] + a, starts[i] + b]))
    return (
      <FilmStyleContext.Provider value={style}>
        <BrandFonts font={style.font}><SnapCnUIProvider theme={style.snap} mode={style.mode}>
          <AbsoluteFill style={{ background: style.color.paper }} />
          <Sequence width={layout.W} height={layout.H} style={{ width: layout.W, height: layout.H,
            left: (output.width - layout.W * scale) / 2, top: (output.height - layout.H * scale) / 2,
            transform: `scale(${scale})`, transformOrigin: '0 0' }}>
            {Background && <Background />}
            <Wrapper>
              {list.map((beat, i) => (
                <Sequence key={i} from={starts[i]} durationInFrames={lengths[i].len}>
                  <Parts parts={scenes[i].parts} line={beat.line} slices={scenes[i].slices}
                    voice={voices[i] ? staticFile(voiceFiles(beat.id, beat.variant).audio) : undefined} />
                </Sequence>
              ))}
            </Wrapper>
          </Sequence>
          {music.map((file, i) => file && (
            <Sequence key={i} from={starts[i]} durationInFrames={lengths[i].len}>
              <Music file={file} len={lengths[i].len} words={words.map(([a, b]) => [a - starts[i], b - starts[i]])}
                fadeIn={i ? OV : 0} fadeOut={i < list.length - 1 ? OV : hold(sound.fadeOut)} />
            </Sequence>
          ))}
        </SnapCnUIProvider></BrandFonts>
      </FilmStyleContext.Provider>
    )
  }

  const Compositions = () => <>{Object.keys(film.lists).map(version => (
    <Composition key={version} id={version} component={Video}
      defaultProps={{ version, recs: {}, voices: [], music: [] } as Props}
      calculateMetadata={({ props }: { props: Props }) => film.metadata(props)}
      durationInFrames={1} fps={FPS} width={output.width} height={output.height} />
  ))}</>
  return { ...film, Video, Compositions }
}
