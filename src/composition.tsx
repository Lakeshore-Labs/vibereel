import { Fragment, useMemo, type ComponentType, type ReactNode } from 'react'
import { AbsoluteFill, Composition, Folder, Sequence, staticFile } from 'remotion'
import type { Word } from './artifacts'
import { BrandFonts } from './brand-fonts'
import { createFilm, type Beat, type Props, type Recs } from './film'
import { SnapCnUIProvider } from './lib/snap-cn-ui/theme'
import { Music } from './music'
import { Parts } from './scene'
import { defaultFilmStyle, FilmStyleContext, type FilmStyle } from './style'

// The film's style, fonts and snapcn theme around a part, on the film's paper.
export const FilmProviders = ({ style, children }: { style: FilmStyle; children: ReactNode }) => (
  <FilmStyleContext.Provider value={style}>
    <BrandFonts font={style.font}><SnapCnUIProvider theme={style.snap} mode={style.mode}>
      <AbsoluteFill style={{ background: style.color.paper }} />
      {children}
    </SnapCnUIProvider></BrandFonts>
  </FilmStyleContext.Provider>
)

// `video`: the video's directory name, videos/<video>/; .video-vibe/tts/<video>/takes.json names its current takes.
export type CompositionOptions = {
  video: string
  beats: Record<string, Beat>
  versions: Record<string, string[]>
  style?: FilmStyle
  output?: { width: number; height: number }
  Background?: ComponentType
  Wrapper?: ComponentType<{ children: ReactNode }>
}

export function createComposition({ video, beats, versions, style = defaultFilmStyle,
  output = { width: style.layout.W, height: style.layout.H }, Background, Wrapper = Fragment }: CompositionOptions) {
  const { FPS, layout, motion: { OV }, hold, sound, timing } = style
  const resolve = (beat: Beat, recs: Recs, words?: Word[] | null) =>
    timing.timeline(beat.parts({ beat, recs, recorded: recs[beat.id] }), beat.line, words, beat.variant ? `${beat.id}:${beat.variant}` : beat.id)
  const measure = (beat: Beat, words: Word[] | null, recs: Recs) => {
    const { parts } = resolve(beat, recs, words)
    return { len: timing.partsLength(parts), partStarts: timing.place(parts).map((p) => p.at) }
  }
  const film = createFilm({ video, beats, versions, fps: FPS, overlap: OV, musicTail: sound.tail, measure })
  const scale = Math.min(output.width / layout.W, output.height / layout.H)

  const Video = ({ version, recs, voices, audio = [], music }: Props) => {
    const list = film.lists[version]
    if (!list) throw new Error(`no version "${version}"`)
    const scenes = useMemo(() => timing.place(list.map((beat, i) => {
      const scene = resolve(beat, recs, voices[i])
      return { beat, ...scene, len: timing.partsLength(scene.parts), music: music[i] ?? null, voice: voices[i] ? audio[i] ?? null : null }
    })), [list, recs, voices, audio, music])
    // Every spoken word, in frames of the film: a music cue ducks under the narration across its beat's edges too.
    const words = scenes.flatMap((scene) => timing.wordSpans(scene.slices).map(([a, b]): [number, number] => [scene.at + a, scene.at + b]))
    return (
      <FilmProviders style={style}>
        <Sequence width={layout.W} height={layout.H} style={{ width: layout.W, height: layout.H,
          left: (output.width - layout.W * scale) / 2, top: (output.height - layout.H * scale) / 2,
          transform: `scale(${scale})`, transformOrigin: '0 0' }}>
          {Background && <Background />}
          <Wrapper>
            {scenes.map(({ beat, at, len, parts, slices, voice }, i) => (
              <Sequence key={i} from={at} durationInFrames={len}>
                <Parts parts={parts} line={beat.line} slices={slices}
                  voice={voice ? staticFile(voice) : undefined} />
              </Sequence>
            ))}
          </Wrapper>
        </Sequence>
        {scenes.map(({ at, len, music: file }, i) => file && (
          <Sequence key={i} from={at} durationInFrames={len}>
            <Music file={file} len={len} words={words.map(([a, b]) => [a - at, b - at])}
              fadeIn={i ? OV : 0} fadeOut={i < scenes.length - 1 ? OV : hold(sound.fadeOut)} />
          </Sequence>
        ))}
      </FilmProviders>
    )
  }

  // Each version is the composition of its name. Each beat alone (`beat-<id>`, `beat-<id>-<variant>`) is
  // `<video>-beat-<id>…`, so videos that share a beat do not register the same id. A video's compositions are in a
  // Studio folder of its name.
  const Compositions = () => <Folder name={video}>{Object.keys(film.lists).map(version => (
    <Composition key={version} id={Object.hasOwn(versions, version) ? version : `${video}-${version}`} component={Video}
      defaultProps={{ version, recs: {}, voices: [], music: [] } satisfies Props}
      calculateMetadata={({ props }: { props: Props }) => film.metadata(props)}
      durationInFrames={1} fps={FPS} width={output.width} height={output.height} />
  ))}</Folder>
  return { ...film, Video, Compositions }
}
