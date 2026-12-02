// A video: a Remotion composition. Its title and close are snapcn components (npx shadcn@latest add @snapcn/<name>,
// installed into components/snap-cn), and the product beat is the product itself: here a React component
// (components/task-list.tsx) filmed with vibereel's Live. It needs no app and no recording. Build a film the same way:
// every beat that is not the product is a snapcn component, picked with snapcn's skill; the product is footage
// (Bleed or Lift over a recording) or Live.
import { configSchema, narrationSchema } from '@lakeshore-labs/vibereel'
import { createComposition } from '@lakeshore-labs/vibereel/composition'
import { beat } from '@lakeshore-labs/vibereel/film'
import { byText, click, Live, typeText } from '@lakeshore-labs/vibereel/parts'
import { createFilmStyle, styleSchema } from '@lakeshore-labs/vibereel/style'
import type { ReactNode } from 'react'
import { AbsoluteFill } from 'remotion'
import { AnnounceTitle } from '@/components/snap-cn/announce-title'
import { WordmarkCut } from '@/components/snap-cn/wordmark-cut'
import { SnapCnUIProvider } from '@/lib/snap-cn-ui'
import { TaskList } from '../../components/task-list'
import config from '../../vibereel.config.yaml'
import narrationFile from './narration.yaml'

// The video reads only what it renders from the config, the theme and the frame defaults, so the voice settings stay
// out of the bundle.
const theme = styleSchema.parse(config.theme)
const { fps, size } = configSchema.shape.defaults.parse(config.defaults)
const narration = narrationSchema.parse(narrationFile)
// The film is laid out on snapcn's 1280x720 stage, the size its components are designed for, and rendered at the
// config's size (1920x1080): createComposition scales the stage up, so nothing is re-laid out.
const style = createFilmStyle({ ...theme, fps, layout: { W: 1280, H: 720 } })

// A beat is an id, a title, its narration line, and its parts. `say` is the part's share of the line. A snapcn part
// runs its component's natural length (the Length column of snapcn's component index: announce-title is 170 frames),
// and `keep: true` keeps it that long however short the line is; a longer line holds it longer. Its colours and copy
// go in through props: the component's own motion is never edited. `symbolPath=""`: no mark (yours goes here as an
// SVG path in a 0 0 100 100 box). `enter: 'none'`: the film opens on the component's own first frame. Between beats,
// `whip` moves one shot out and the next in, rather than fading one over the other (snapcn's anti-patterns, 12). The
// last argument lists the recordings the beat uses: none here.
const intro = beat('intro', 'Intro', narration.intro, () => [
  {
    len: 170, say: narration.intro, keep: true, enter: 'none', exit: 'whip',
    el: (
      <AnnounceTitle eyebrow="Introducing" title="vibereel" tagline="Your product, on film, made from code."
        fieldColor={style.color.accent} titleColor={style.color.accent} symbolPath="" />
    ),
  },
], [])

// The product beat: Live runs the component and drives it with acts at frames of the part (type into the input, click
// Add, tick a task); the cursor travels to each act's element. Your product's own components work the same way. The
// stage fills most of the 1280x720 frame, so the UI reads at a glance (see the make-film skill's framing reference).
const stage = { width: 1120, height: 600 }
const acts = [
  ...typeText(style.sec(1), 'input[aria-label="New task"]', 'Render the film'),
  click(style.sec(2.4), byText('Add', 'button')),
  click(style.sec(3.6), (root) => byText('Write the script', 'label')(root)?.querySelector('input')),
]
const tasks = beat('tasks', 'Tasks', narration.tasks, () => [
  {
    len: style.sec(5), say: narration.tasks, keep: true, enter: 'whip', exit: 'whip',
    el: (
      <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center' }}>
        <Live acts={acts} {...stage}>
          <TaskList initial={[{ title: 'Write the script', done: false }, { title: 'Record the voice', done: false }, { title: 'Pick the music', done: true }]} />
        </Live>
      </AbsoluteFill>
    ),
  },
], [])

// The close: snapcn's wordmark-cut (66 frames), the name and nothing else. `endHoldFrames` holds its last frame for a
// second, a calm end card, instead of fading it out.
const close = beat('close', 'Close', narration.close, () => [
  { len: 66, endHoldFrames: style.sec(1), say: narration.close, enter: 'whip', el: <WordmarkCut word="vibereel." /> },
], [])

// snapcn components installed in this project read their colours from this project's lib/snap-cn-ui theme: the
// Wrapper hands them the film's palette and mode.
const Wrapper = ({ children }: { children: ReactNode }) => <SnapCnUIProvider theme={style.snap} mode={style.mode}>{children}</SnapCnUIProvider>

// `video` is this directory's name: .vibereel/tts/example/takes.json names its current voice takes. Each version is a
// list of beats, rendered as out/<version>.mp4.
export const { Compositions } = createComposition({
  video: 'example', beats: { intro, tasks, close }, versions: { example: ['intro', 'tasks', 'close'] }, style, output: size, Wrapper,
})
