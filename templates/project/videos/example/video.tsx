// A video: a Remotion composition built from the library's parts and any component (snapcn, shadcn or your own).
import { configSchema, narrationSchema } from '@lakeshore-labs/video-vibe'
import { createComposition } from '@lakeshore-labs/video-vibe/composition'
import { beat } from '@lakeshore-labs/video-vibe/film'
import { Bleed, Title } from '@lakeshore-labs/video-vibe/parts'
import { createFilmStyle } from '@lakeshore-labs/video-vibe/style'
import { parse } from 'yaml'
import configFile from '../../video-vibe.config.yaml'
import narrationFile from './narration.yaml'

const config = configSchema.parse(parse(configFile))
const narration = narrationSchema.parse(parse(narrationFile))
const style = createFilmStyle({ ...config.theme, fps: config.defaults.fps })

// One beat: a title, then the recording full bleed while the line is said over it. `recs` holds each recording the
// beat names (here `example`, from .video-vibe/captures/example/events.json) once it is recorded.
const example = beat('example', 'Example', narration.example, ({ recs }) => {
  const rec = recs.example
  return [
    { len: style.sec(2.5), el: <Title eyebrow="Video Vibe" lines={['An *example* page']} /> },
    ...(rec ? [{ len: style.sec(rec.duration), say: narration.example, keep: true, el: <Bleed src="example" rec={rec} camera="auto" /> }] : []),
  ]
}, ['example'])

export const { Compositions } = createComposition({ beats: { example }, versions: { example: ['example'] }, style, output: config.defaults.size })
