# Composing a video

[README](../../../README.md) · [Getting started](getting-started.md) · [Recording](recording.md) · [Narration](narration.md) · [Composing](composing.md) · [CLI](cli.md) · [Library](library.md)

A video is a Remotion composition. The example's `video.tsx`, a snapcn title, the product filmed with `Live`, and a snapcn close:

```tsx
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

## The stage

A new project's videos are laid out on snapcn's stage, 1280x720, the size snapcn's components are designed for: `createFilmStyle({ ...theme, fps, layout: { W: 1280, H: 720 } })`. `createComposition` renders at `output` (the config's `defaults.size`, 1920x1080) by scaling the stage up, so nothing is laid out twice. vibereel's parts size their type, margins and cursor to the stage (`style.unit`, the stage's px per 1920x1080 px); footage, `Bleed`'s camera and coordinates in recording px are the same on any stage. A `Lift` box, a `Headline`'s `x`/`y` or a `Live` stage you place yourself are stage px.

## snapcn parts

A snapcn component is a part like any other. Find it in snapcn's component index (`.claude/skills/snapcn/references/components/index.md`), install it with `npx shadcn@latest add @snapcn/<name>` (into `components/snap-cn/`, its core into `lib/snap-cn-ui/`), and import it from `@/components/snap-cn/<name>`.

- `len` is the component's natural length (the index's Length column), and `keep: true` holds it that long however short the line is. Without `keep`, a part with `say` ends shortly after its phrase, cutting the component off mid-shot.
- Copy, colours and images go in through props; the component's motion is not edited.
- `createComposition`'s `Wrapper` passes the film's palette to the project's snapcn theme, as the example does: `<SnapCnUIProvider theme={style.snap} mode={style.mode}>` from `@/lib/snap-cn-ui`. vibereel's own parts use the theme inside the package.
- Beats overlap by `pace.transition`. A part's `enter`/`exit` is how it hands over: `whip` moves one shot out as the next moves in, which snapcn wants between scenes (anti-patterns, 12); the default `fade` lays one over the other. `enter: 'none'` opens the film on the component's first frame, and `endHoldFrames` holds the last frame instead of fading out.

## vibereel's parts and snapcn's

`Bleed` is snapcn's `screen-recording` (the camera) and `cursor-track` (the clicks), driven by a recording's `events.json`: `camera="auto"` plans pushes from the recorded clicks, and the cursor clicks where the recording clicked. Where snapcn's product-demo skill plays `public/recording.mp4`, a vibereel project plays `staticFile('captures/<name>/raw.mp4')` (the public dir is `.vibereel/`). Use `Bleed` for a recording, or snapcn's `screen-recording`, `laptop-frame` or `cursor-track` with that `src` when the shot is theirs (a recording on a laptop that opens and zooms in).

## vibereel's parts

- `Bleed`, `Lift` and `Panel` take a recording's name as `src`, or a still: an image imported from `assets/` (`import catalog from '../../assets/catalog.png'`), or a path in `.vibereel/`.
- `Bleed` fills the frame with a recording under a camera:
  - `clips` are recording seconds played back to back.
  - `page` crops to part of the recording, and `fill` continues a short page.
  - `camera` is `[{ at, zoom, x, y, duration }]`, or `"auto"` to zoom on the recorded clicks (OpenScreen's planner).
  - `redact` covers or blurs rects; `marks` highlights them; the cursor shows the clicks. All of them follow the camera.
- `Lift` floats regions of one recording frame on a labelled card, and `EndDim` darkens the end frame under it.
- `Marker` highlights a region.
- `Title` and `Headline` set *accented* titles that never overflow (`fitText`): a plain card, for a section heading or a quick draft. A film's title and close are snapcn components. With `wrap`, a `Headline`'s (or `Title`'s) lines wrap within its width at its size instead, for copy laid out for a column.
- `Captions` lights the spoken word.
- `Cursor` adds an optional click sound (`theme.sound.click`).
- `Live` films the product's own React components instead of a recording: import them from its source, fake its data layer in memory, and drive them with acts at frames (`click`, `dblclick`, `typeText`, `point`, `run`). Every act up to a frame has run, and the components have settled (`idle`, `ready`), before the frame is taken; a seek backwards mounts them again and replays, so every frame is the same however it is reached. The cursor travels to each act's element and clicks as it runs. Freeze the components' CSS animations and transitions in the project's CSS.
- `Shot`, `Panel` and `SideBySide` frame a recording as a window or a card.

`BleedStudio` and `LiftStudio` (from `/studio`, Studio only) register one shot with its zod schema, so Studio's props panel edits its clips, camera, covers and marks live.

Every coordinate is in recording CSS px (`events.json` `size`). Part times are frames: `style.sec(s)`, `style.atRec(from, rec)` and `shotFrame(clips, fps, t)` convert from seconds.

Any other component works too, because a video is plain Remotion.

The theme in `vibereel.config.yaml` is `createFilmStyle`'s options: `mode`, `font`, `palette`, `tempo`, `pace`, `sound` and `cue`. Music ducks under each spoken word.
