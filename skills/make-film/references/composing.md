# Composing a video

[README](../../../README.md) · [Getting started](getting-started.md) · [Recording](recording.md) · [Narration](narration.md) · [Composing](composing.md) · [CLI](cli.md) · [Library](library.md)

A video is a Remotion composition. The example's `video.tsx`:

```tsx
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
```

A beat that plays a recording names it and gets its events in `recs` once it is recorded:

```tsx
const tour = beat('tour', 'Tour', narration.tour, ({ recs }) => [
  { len: style.sec(recs.app?.duration ?? 1), say: narration.tour, keep: true, el: <Bleed src="app" rec={recs.app} camera="auto" /> },
], ['app'])
```

- `beat(id, title, line, parts, recordings, variants?)`: `parts` returns the beat's parts. `recs` holds each named recording's `events.json` once it is recorded.
- A part's `say` phrases are the line, in order. Each plays from the take where it is said, and the part lasts as long as its words. A phrase the take does not say fails the render, naming the beat and the phrase.
- The beat plays the take `tts/<video>/takes.json` names for its line, while that take says it.
- `createComposition({ video, beats, versions, style, output })` registers one composition per version, and one per beat alone, `<video>-beat-<id>` (`<video>-beat-<id>-<variant>` with a variant line), in a Studio folder named `<video>`. Several videos can share a beat: each registers its own. `video` is the video's directory name, whose current takes `tts/<video>/takes.json` names.

The parts:

- `Bleed`, `Lift` and `Panel` take a recording's name as `src`, or a still: an image imported from `assets/` (`import catalog from '../../assets/catalog.png'`), or a path in `.vibereel/`.
- `Bleed` fills the frame with a recording under a camera:
  - `clips` are recording seconds played back to back.
  - `page` crops to part of the recording, and `fill` continues a short page.
  - `camera` is `[{ at, zoom, x, y, duration }]`, or `"auto"` to zoom on the recorded clicks (OpenScreen's planner).
  - `redact` covers or blurs rects; `marks` highlights them; the cursor shows the clicks. All of them follow the camera.
- `Lift` floats regions of one recording frame on a labelled card, and `EndDim` darkens the end frame under it.
- `Marker` highlights a region.
- `Title` and `Headline` set *accented* titles that never overflow (`fitText`). With `wrap`, a `Headline`'s (or `Title`'s) lines wrap within its width at its size instead, for copy laid out for a column.
- `Captions` lights the spoken word.
- `Cursor` adds an optional click sound (`theme.sound.click`).
- `Live` films the product's own React components instead of a recording: import them from its source, fake its data layer in memory, and drive them with acts at frames (`click`, `dblclick`, `typeText`, `point`, `run`). Every act up to a frame has run, and the components have settled (`idle`, `ready`), before the frame is taken; a seek backwards mounts them again and replays, so every frame is the same however it is reached. The cursor travels to each act's element and clicks as it runs. Freeze the components' CSS animations and transitions in the project's CSS.
- `Shot`, `Panel` and `SideBySide` frame a recording as a window or a card.

`BleedStudio` and `LiftStudio` (from `/studio`, Studio only) register one shot with its zod schema, so Studio's props panel edits its clips, camera, covers and marks live.

Every coordinate is in recording CSS px (`events.json` `size`). Part times are frames: `style.sec(s)`, `style.atRec(from, rec)` and `shotFrame(clips, fps, t)` convert from seconds.

Any other component works too, because a video is plain Remotion. snapcn components install with `npx shadcn@latest add @snapcn/<name>` into `components/` (via `components.json` and the `@/` alias). The full list of names is at <https://snapcn.dev/llms.txt>.

The theme in `vibereel.config.yaml` is `createFilmStyle`'s options: `mode`, `font`, `palette`, `tempo`, `pace`, `sound` and `cue`. Music ducks under each spoken word.
