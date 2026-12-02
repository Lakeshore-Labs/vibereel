# Composing a video

[README](../../../README.md) · [Getting started](../../make-film/references/getting-started.md) · [Recording](../../film-footage/references/recording.md) · [Narration](../../film-finish/references/narration.md) · [Composing](composing.md) · [CLI](../../make-film/references/cli.md) · [Library](library.md)

A video is a Remotion composition. The example's `video.tsx`, a snapcn title, the product filmed with `Live`, and a snapcn close:

```tsx
// A video: a Remotion composition. Its title and close are snapcn components (npx shadcn@4.23.1 add @snapcn/<name>,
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
// and `keep: true` keeps it that long however short the line is; a longer line holds its last frame longer. The
// component is the part's `el` itself, filling the stage: no container around it to centre, shrink or crop it. Its
// colours and copy go in through props: the component's own motion is never edited. `symbolPath=""`: no mark (yours goes here as an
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
// Add, tick a task); the cursor travels to each act's element. Your product's own components work the same way. Live
// fills the 1280x720 stage, and its camera (snapcn screen-recording's moves) establishes the whole UI, then pushes in
// on the one moment that matters: here the tasks, as one is ticked. A move's `target` is an element (a selector,
// `byText`, or several), framed with `pad` px around it (see the make-film skill's framing reference).
const acts = [
  ...typeText(style.sec(1), 'input[aria-label="New task"]', 'Render the film'),
  click(style.sec(2.4), byText('Add', 'button')),
  click(style.sec(3.6), (root) => byText('Write the script', 'label')(root)?.querySelector('input')),
]
const camera = [
  { at: style.sec(2.7), duration: 20, target: [byText('Write the script', 'span'), byText('Render the film', 'span')], pad: 64 },
]
const tasks = beat('tasks', 'Tasks', narration.tasks, () => [
  {
    len: style.sec(5), say: narration.tasks, keep: true, enter: 'whip', exit: 'whip',
    el: (
      <Live acts={acts} camera={camera} width={style.layout.W} height={style.layout.H}>
        {/* The page around the product: Live fills the stage, and the product lays itself out in it. */}
        <AbsoluteFill style={{ padding: 56 }}>
          <TaskList initial={[{ title: 'Write the script', done: false }, { title: 'Record the voice', done: false }, { title: 'Pick the music', done: true }]} />
        </AbsoluteFill>
      </Live>
    ),
  },
], [])

// The close: snapcn's wordmark-cut (66 frames), the name and nothing else. It is made for a 4–8 letter name: it frames
// part of the word, then cuts to its last letters (the index's Don't-use column); a longer name closes on another card. `endHoldFrames` holds its last frame for a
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

A new project's videos are laid out on snapcn's stage, 1280x720, the size snapcn's components are designed for: `createFilmStyle({ ...theme, fps, layout: { W: 1280, H: 720 } })`. `createComposition` renders at `output` (the config's `defaults.size`, 1920x1080) by scaling the stage up, so nothing is laid out twice. vibereel's parts size their type, margins and cursor to the stage (`style.unit`, the stage's px per 1920x1080 px); footage, `Bleed`'s camera and coordinates in recording px are the same on any stage. A `Lift` box, a `Headline`'s `x`/`y`, a `Live` stage and its camera's points are stage px.

## snapcn parts

A snapcn component is a part like any other. Find it in snapcn's component index (`.claude/skills/snapcn/references/components/index.md`) or with shadcn's CLI from the project directory (`npx shadcn@4.23.1 search @snapcn -q "<words>"`, then `npx shadcn@4.23.1 view @snapcn/<name>` for its files), read its own page (`components/<name>.md` beside the index, or `https://snapcn.dev/docs/<category>/<name>.md`) for its props, its length and when not to use it, install it with `npx shadcn@4.23.1 add @snapcn/<name>` (into `components/snap-cn/`, its core into `lib/snap-cn-ui/`), and import it from `@/components/snap-cn/<name>`.

- `len` is the component's natural length for your content: the index's Length column, adjusted by the rule on its page (status-cycle: 198 frames for four statuses and five chips, 30 more per status and 8 per chip). `keep: true` holds it that long however short the line is. Without `keep`, a part with `say` ends shortly after its phrase, cutting the component off mid-shot. A line longer than the part holds the component's last frame: the component never runs past its own length.

### Placing a snapcn component on the stage

A snapcn component lays itself out on the whole composition: it reads `useVideoConfig()`, which is the 1280x720 stage inside `createComposition` (the stage `Sequence` passes its size to everything in it), and sizes its type, camera and margins as fractions of it. So:

- **The component is the part's `el`, and nothing else.** No `AbsoluteFill`, flex box or sized `div` around it to centre, pad or shrink it, no `transform: scale`, no `overflow: hidden` box that crops it: each one fights the component's own framing.
- **Its framing is its design.** Read the component's page before calling a frame wrong. wordmark-cut frames a word twice the frame's width and cuts to its last letters (made for 4–8 letters: a longer name closes on another card, such as `text-reveal`); status-cycle's second act is a column of chips a fifth of the frame tall, stepping up past the top edge; terminal-simulator is a camera flying from its headline to its command panel to its terminal. Its type sizes come from the stage; leave the size props alone unless the page says otherwise.
- **Keep the shots it is made of.** A component whose props skip parts of it (`intro={null}`, `command={null}`) is a smaller shot: terminal-simulator with both stations skipped is a static terminal with its text left of centre. Skip a station only when the beat has nothing for it.
- **Fit the content to it.** Short labels (status-cycle's statuses are one or two words), real output pasted short (a terminal line wide enough shrinks the type to fit), a name the length the component is made for. When the content does not fit, pick another component rather than forcing it.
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
  - Give it the whole stage, `width={style.layout.W} height={style.layout.H}`, as the part's `el`: the product lays itself out in it, and the camera has the frame to work with. Size the product's page so its UI reads at the wide shot (a page laid out at a smaller CSS size and scaled up, `transform: scale(1.3)` on its root, reads larger).
  - `camera` is the same moves as `Bleed`'s, snapcn screen-recording's `{ at, duration, zoom, x, y }` with `x`, `y` in stage px. A move may name a `target` instead of a point: an element as acts name one (a selector, `byText(...)`, a function), or a list of them (their union), framed with `pad` px around it (default 32) at a zoom that fits it (at most `maxZoom`, default 2.5) unless `zoom` is given. It is measured in every frame as that frame shows it. A target that is not in the page at a frame (a dialog not open yet, a frame rendered alone) does not fail the render: the move takes its `fallback` pose (`{ zoom, x, y }` in stage px), or without one the camera holds the pose it had, and the render log warns once. A Live beat establishes the whole UI, pushes in on the one moment that matters (snapcn's product-demo rule), and pulls back (`{ at, zoom: 1 }`) if the beat goes on after it:

    ```tsx
    const camera: LiveMove[] = [
      { at: sent + style.sec(0.5), duration: 30, target: [byText('2 tool calls'), '[data-slot="file-tree"]'], pad: 40 },
      { at: style.sec(11), duration: 25, zoom: 1 },
    ]
    <Live acts={acts} camera={camera} width={style.layout.W} height={style.layout.H}><Chat /></Live>
    ```
  - The cursor: Live draws it only when an act aims (`click`, `dblclick`, `typeText` and `point` aim at their element; `run` does not) and `cursor` is above 0 (its height in stage px, default 30; `cursor={0}` hides it). It enters from `cursorFrom` (default below the stage, 70% across) shortly before the first aimed act, then for each aimed act travels `travel` frames (default 16) to the centre of the act's element, arriving on the act's `at`, and rings a click there, except `point`, which only rests on it. It moves with the camera and keeps its size on screen as the camera zooms. To show a hover or lead the eye without a click, `point`; for no cursor at all in a beat, `cursor={0}`.
  - Acts must be safe to re-run, in order, from the start: a seek backwards, or a render tab starting in the middle of the beat, mounts the components afresh and runs every act up to the frame again, at once. So keep each act's effect in the components (no wall time, no random ids, no module-level state the fake keeps across mounts: make the fake inside the tree or reset it on mount), and never let acts undo each other (a checkbox clicked twice, a dialog opened then closed that a later move targets): each act moves the page forward.
  - State that defines the shot (who is signed in, which page or tab, the data loaded) comes from the frame, not from an act: derive it from `useCurrentFrame()` or a prop such as `signInAt` (`<App user={frame >= signInAt ? demoUser : null} />`). Then a frame rendered alone shows the same page as one reached in order; acts are for what a person does on that page.
  - Check a Live beat both ways, and compare: in order, one tab (`pnpm exec remotion render <video> out/check.mp4 --frames=<a>-<b> --concurrency=1`), and frame by frame, each frame alone (`pnpm vibereel review <video> --frame <n> ...`, with `--rects "<selector>,..."` to see where elements are, or not, at that frame). A frame that differs between the two depends on how it was reached: an act that is not safe to re-run, or state an act set that should come from the frame. `pnpm vibereel review <video> --beat <id>` gives the beat's sheet.
- `Shot`, `Panel` and `SideBySide` frame a recording as a window or a card.

`BleedStudio` and `LiftStudio` (from `/studio`, Studio only) register one shot with its zod schema, so Studio's props panel edits its clips, camera, covers and marks live.

Every coordinate is in recording CSS px (`events.json` `size`). Part times are frames: `style.sec(s)`, `style.atRec(from, rec)` and `shotFrame(clips, fps, t)` convert from seconds.

Any other component works too, because a video is plain Remotion.

The theme in `vibereel.config.yaml` is `createFilmStyle`'s options: `mode`, `font`, `palette`, `tempo`, `pace`, `sound` and `cue`. Music ducks under each spoken word.
