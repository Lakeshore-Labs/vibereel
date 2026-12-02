// A video: a Remotion composition built from the library's parts and any component (snapcn, shadcn or your own). This
// one needs no app and no recording: a title, then a React component (components/task-list.tsx) filmed with Live.
import { configSchema, narrationSchema } from '@lakeshore-labs/vibereel'
import { createComposition } from '@lakeshore-labs/vibereel/composition'
import { beat } from '@lakeshore-labs/vibereel/film'
import { byText, click, Live, Title, typeText } from '@lakeshore-labs/vibereel/parts'
import { createFilmStyle, styleSchema } from '@lakeshore-labs/vibereel/style'
import { AbsoluteFill } from 'remotion'
import { TaskList } from '../../components/task-list'
import config from '../../vibereel.config.yaml'
import narrationFile from './narration.yaml'

// The video reads only what it renders from the config, the theme and the frame defaults, so the voice settings stay
// out of the bundle.
const theme = styleSchema.parse(config.theme)
const { fps, size } = configSchema.shape.defaults.parse(config.defaults)
const narration = narrationSchema.parse(narrationFile)
const style = createFilmStyle({ ...theme, fps })

// A beat is an id, a title, its narration line, and its parts. `say` is the part's share of the line: the part lasts at
// least as long as the voice take says it. The last argument lists the recordings the beat uses: none here.
const intro = beat('intro', 'Intro', narration.intro, () => [
  { len: style.sec(2.5), say: narration.intro, el: <Title eyebrow="vibereel" lines={['Your product, *on film*']} /> },
], [])

// Live runs the component and drives it with acts at frames of the part: type into the input, click Add, tick a task.
// The cursor travels to each act's element. Any React component works the same way, your product's own included.
const stage = { width: 1100, height: 560 }
const acts = [
  ...typeText(style.sec(1), 'input[aria-label="New task"]', 'Render the film'),
  click(style.sec(2.4), byText('Add', 'button')),
  click(style.sec(3.6), (root) => byText('Write the script', 'label')(root)?.querySelector('input')),
]
const tasks = beat('tasks', 'Tasks', narration.tasks, () => [
  {
    len: style.sec(5), say: narration.tasks, keep: true,
    el: (
      <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center' }}>
        <Live acts={acts} {...stage}>
          <TaskList initial={[{ title: 'Write the script', done: false }, { title: 'Record the voice', done: false }]} />
        </Live>
      </AbsoluteFill>
    ),
  },
], [])

// `video` is this directory's name: .vibereel/tts/example/takes.json names its current voice takes. Each version is a
// list of beats, rendered as out/<version>.mp4.
export const { Compositions } = createComposition({ video: 'example', beats: { intro, tasks }, versions: { example: ['intro', 'tasks'] }, style, output: size })
