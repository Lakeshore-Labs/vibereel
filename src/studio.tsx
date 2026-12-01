// A single shot as its own Studio composition, with Bleed's or Lift's zod schema, so Studio's props panel edits its
// clips, page, camera moves, covers and markers live. Tune a shot there, then copy the values into the beat.
import { useMemo, type ReactNode } from 'react'
import { AbsoluteFill, Composition, type CalculateMetadataFunction } from 'remotion'
import type { z } from 'zod'
import { BrandFonts } from './brand-fonts'
import { clipsLength, clipsOf } from './clips'
import { readAsset, recordingFiles } from './film'
import { SnapCnUIProvider } from './lib/snap-cn-ui/theme'
import { Bleed, Lift } from './parts/Bleed'
import { bleedSchema, liftSchema } from './parts/schema'
import { recordedSchema, type RecordedFile as Recorded } from './artifacts'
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

type StudioShotOptions<T> = { id: string; defaultProps: T; style?: FilmStyle; durationInFrames?: number }
type Loaded = { rec?: Recorded | undefined }

// The recording's events.json joins the props (it is not edited), and the shot's length follows its clips plus a hold.
const metadata = <T extends { src: string }>(style: FilmStyle, frames: (props: T & Loaded) => number, given?: number):
  CalculateMetadataFunction<T & Loaded> => async ({ props }) => {
    const rec = await readAsset(recordingFiles(props.src).events).then((data) => recordedSchema.parse(data), () => undefined)
    return { props: { ...props, rec }, durationInFrames: given ?? Math.max(1, frames({ ...props, rec })) }
  }

export const BleedStudio = ({ id, defaultProps, style = defaultFilmStyle, durationInFrames }: StudioShotOptions<z.infer<typeof bleedSchema>>) => {
  const component = useMemo(() => (props: z.infer<typeof bleedSchema> & Loaded) => <FilmProviders style={style}><Bleed {...props} /></FilmProviders>, [style])
  return (
    <Composition id={id} schema={bleedSchema} defaultProps={defaultProps} component={component} fps={style.FPS} width={style.layout.W} height={style.layout.H}
      durationInFrames={durationInFrames ?? 1}
      calculateMetadata={metadata(style, (p) => clipsLength(clipsOf(p.rec, p.clips, p.from, p.to), style.FPS) + style.hold(2), durationInFrames)} />
  )
}

export const LiftStudio = ({ id, defaultProps, style = defaultFilmStyle, durationInFrames }: StudioShotOptions<z.infer<typeof liftSchema>>) => {
  const component = useMemo(() => (props: z.infer<typeof liftSchema> & Loaded) => <FilmProviders style={style}><Lift {...props} /></FilmProviders>, [style])
  return (
    <Composition id={id} schema={liftSchema} defaultProps={defaultProps} component={component} fps={style.FPS} width={style.layout.W} height={style.layout.H}
      durationInFrames={durationInFrames ?? 1} calculateMetadata={metadata(style, (p) => (p.at ?? 0) + style.hold(3), durationInFrames)} />
  )
}
