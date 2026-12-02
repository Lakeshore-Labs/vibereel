// A video: a Remotion composition built from the library's parts and any component (snapcn, shadcn or your own).
import { configSchema, narrationSchema } from '@lakeshore-labs/vibereel'
import { createComposition } from '@lakeshore-labs/vibereel/composition'
import { beat } from '@lakeshore-labs/vibereel/film'
import { Bleed, Title } from '@lakeshore-labs/vibereel/parts'
import { createFilmStyle, styleSchema } from '@lakeshore-labs/vibereel/style'
import config from '../../vibereel.config.yaml'
import narrationFile from './narration.yaml'

// The video reads only what it renders from the config, the theme and the frame defaults, so the voice settings stay
// out of the bundle; the app's origin is $APP_ORIGIN, from .env, which the video never reads.
const theme = styleSchema.parse(config.theme)
const { fps, size } = configSchema.shape.defaults.parse(config.defaults)
const narration = narrationSchema.parse(narrationFile)
const style = createFilmStyle({ ...theme, fps })

// One beat: a title, then the recording full bleed while the line is said over it. `recs` holds each recording the
// beat names (here `example`, from .vibereel/captures/example/events.json) once it is recorded.
const example = beat('example', 'Example', narration.example, ({ recs }) => {
  const rec = recs.example
  return [
    { len: style.sec(2.5), el: <Title eyebrow="vibereel" lines={['An *example* page']} /> },
    ...(rec ? [{ len: style.sec(rec.duration), say: narration.example, keep: true, el: <Bleed src="example" rec={rec} camera="auto" /> }] : []),
  ]
}, ['example'])

// `video` is this directory's name: .vibereel/tts/example/takes.json names its current voice takes.
export const { Compositions } = createComposition({ video: 'example', beats: { example }, versions: { example: ['example'] }, style, output: size })
