# vibereel

vibereel makes narrated product videos of real web apps. Playwright runs a recording file and captures the browser, ElevenLabs voices the narration, and the video itself is a Remotion composition in TSX built from vibereel's parts and any other component. [docs/design.md](docs/design.md) has the design and what comes next.

| What | Form | Run by |
| --- | --- | --- |
| A recording | `recordings/<name>.yaml`, [webreel](https://github.com/vercel-labs/webreel)'s step vocabulary | `vibereel record` (Playwright) |
| Narration | `videos/<slug>/narration.yaml`, a line per beat | `vibereel voice` (ElevenLabs, or macOS `say` for drafts) |
| Look, voice, defaults | `vibereel.config.yaml` | the videos and the tools |
| The video | `videos/<slug>/video.tsx`, a Remotion composition | Remotion: Studio, `vibereel render`, a Player |

Every file has a zod schema. The tools parse each file they read or write, and a bad file is named with its issue. A video reads the files the tools wrote as their types, and parses the config and narration with zod/mini, so a Player bundles no full zod.

## Start a project

Install with Node 22.18 or newer, pnpm 10, FFmpeg (with `ffprobe`) and Git access to Lakeshore-Labs/vibereel. From a vibereel checkout, `pnpm install --frozen-lockfile && pnpm build`, then:

```sh
node scripts/cli.mjs init ../my-product-videos
```

If vibereel is already a dependency, run `pnpm exec vibereel init [dir]`. `init` never overwrites a file. It writes:

```
vibereel.config.yaml     theme, voice, defaults (fps, size, baseUrl: $APP_ORIGIN); $VAR from the environment or .env
remotion.ts              the Remotion entry: every video's compositions
remotion.config.ts       entry, public dir .vibereel/, YAML imported as data, the @/ alias
modules.d.ts             types for YAML and asset imports
components.json          shadcn and snapcn components go to components/
assets/                  logo, fonts, music: imported by the videos
recordings/example.yaml  a recording; recordings/include/ holds shared steps
videos/example/          video.tsx and narration.yaml, plus one-off assets
.gitignore               node_modules/ .vibereel/ .auth/ out/ .env .env.* (but not .env.example)
.env.example             ELEVENLABS_API_KEY, APP_ORIGIN
README.md                what goes where, and the commands
```

The tools generate the rest:

```
.vibereel/captures/<recording>/raw.mp4, events.json   from vibereel record
.vibereel/tts/<hash8>.mp3, .json, .vtt                voice takes, shared by every video, from vibereel voice and captions
.vibereel/tts/<video>/takes.json                      each of the video's lines' current take, from vibereel voice
.auth/<name>.json                                     Playwright sign-ins (storageState)
out/                                                  renders
```

`.vibereel/` is Remotion's public dir, so a video reads captures and takes with `staticFile()`. Sign-ins stay out of it, so they never reach a bundle, and the app's origin is `$APP_ORIGIN` in `.env`, so it is in neither the repo nor a video. Authored files go in Git; generated ones do not.

In the project, `pnpm install` also installs the agent skills: `make-film` from this package, plus the Remotion, snapcn and ElevenLabs skills this package declares in its `skills` field (pinned commits). The [skills CLI](https://www.npmjs.com/package/skills) (`skills experimental_sync`) links them into `.claude/skills` and `.agents/skills` and records them in `skills-lock.json`.

```sh
pnpm install
pnpm exec playwright install chrome ffmpeg
pnpm vibereel record recordings/example.yaml
pnpm vibereel voice --draft
pnpm studio
pnpm vibereel render example
```

## Start agents in the project

Run Claude Code or Codex from the project directory, the one with `vibereel.config.yaml`: the skills are installed there, in `.claude/skills` (Claude Code) and `.agents/skills` (Codex), and an agent loads its project skills from the directory it starts in. A project nested in a repository (`product/video`) means starting the agent in `product/video`, not at the repository root. Then ask for the film: `make-film` names the other skills to load at each step.

## The command line

`vibereel <command>` runs in a project (`pnpm vibereel <command>`, or `pnpm exec vibereel`), and reads `.env` first. Each command runs the upstream tool itself (Playwright, Remotion's CLI and renderer, ElevenLabs, FFmpeg) and adds the project's conventions:

| Command | Runs | The convention it adds |
| --- | --- | --- |
| `init [dir]` | (copies `templates/project`) | the project layout above; never overwrites a file |
| `login <name> [url]` | `playwright codegen --save-storage` in Google Chrome | saves to `.auth/<name>.json`, which a recording's `auth: <name>` reads; the url defaults to, and a relative url resolves against, `HOST_ORIGIN` or the config's `defaults.baseUrl` (`$APP_ORIGIN`) |
| `record <recordings/name.yaml> ...` | Playwright | webreel steps, redaction and expects; `.vibereel/captures/<name>/raw.mp4` and `events.json` |
| `voice [video ...]` | ElevenLabs, or macOS `say` with `--draft` | each `narration.yaml` line voiced once into the shared `.vibereel/tts/`, a cost report before spending, `tts/<video>/takes.json` |
| `captions [video ...]` | `@remotion/captions` | a `.vtt` beside each current take |
| `render [video ...] [--master \| --preview]` | `remotion bundle`, then `remotion render` per video | every video version in `remotion.ts` when none is named (not the beats alone or Studio tuning shots), one bundle for all, `out/<video>.mp4`; `--master` masters each to `out/<video>.mastered.mp4`; `--preview` renders half size with x264's `ultrafast` preset to `out/<video>.preview.mp4`, with its timeline (each beat's start and line) in `out/<video>.preview.json` |
| `review <video> [--changed] [--scene <0-1>]` | FFmpeg `select='gt(scene,T)'`, `ssim`; Chrome lays out the sheets | the preview (rendered first when missing or older than the project's files), its frames where the picture changes plus the first and last, to `out/review/<video>/<frame>.png`, `index.json` (frame, time, beat, line, `new`/`changed`/`same` against the last review, kept in `previous/`) and `sheet-N.jpg`, twelve labelled stills a sheet; `--changed`: only changed frames on the sheets |
| `review <video> --frame <n> ...` | `remotion bundle`, `@remotion/renderer` `renderStill` | exact frames, full size, from the composition, to `out/review/<video>/frames/<n>.png` |
| `master <in.mp4> <out.mp4>` | FFmpeg `loudnorm`, two passes | -16 LUFS integrated, -1.5 dBTP, the picture copied |

Studio has no command: `remotion.config.ts` already gives `remotion studio` the entry, the public dir and the YAML loader, so a project runs it as `pnpm studio`.

## Record

A recording file is what Playwright opens and does while it records:

```yaml
# yaml-language-server: $schema=../node_modules/@lakeshore-labs/vibereel/dist/recording.schema.json
url: /runs                     # absolute, or relative to baseUrl, HOST_ORIGIN or the config's defaults.baseUrl
auth: editor                   # start signed in with .auth/editor.json
viewport: { width: 1920, height: 1080 }   # default: the config's defaults.size
waitFor: 'role=table'
include: [include/dismiss-banner.yaml]    # shared steps ({ steps: [...] }), run first
steps:
  - { action: pause, ms: 1500, label: ready }
  - { action: click, selector: 'role=button[name="Run"]', within: 'role=row[name=/Demo project/]', label: run }
  - { action: wait, text: Succeeded, reload: 10000, timeout: 300000, label: done }
  - { action: pause, ms: 2000 }
redact:
  - { selector: '[data-testid=account-menu]' }
expect:
  - { label: The run succeeded, text: Succeeded }
```

`vibereel record recordings/<name>.yaml ...` runs each file in Chrome and writes `.vibereel/captures/<name>/raw.mp4` (60 fps) and `events.json`. The events are each step's start and end in recording seconds, with its action, label and target rect, and each click's point. A step that acts on a target starts when the target is visible and scrolled into view, just before the action, so a click's time and point are where it happens on screen. A video places its camera and highlights from them.

- Steps are webreel's: `click`, `type`, `key`, `scroll`, `hover`, `moveTo`, `drag`, `select`, `wait`, `navigate` and `pause` (not `screenshot`: a still of the page would bypass redaction; take stills from the footage). Targets are `text`, `selector` and `within`. Each step can take a `label`, a `delay` (ms after it) and a `description`. A selector is a Playwright selector.
- Our additions:
  - `wait.reload` reloads the page every that many ms while it waits, for a page that does not update itself.
  - `redact` masks every element a selector matches, in every captured frame.
  - `expect` checks the page after the steps. The results land in `events.json` `expects`, and a failure is reported.
- Sign-in: save a session with `vibereel login editor [url]` (sign in, SSO included, then close the window), and name it with `auth: editor`. Save it again when the session expires: a take that lands on a login page has an expired one.
- Each take starts in a fresh browser session, so first-visit tips, cookie banners and remembered UI state (zoom, collapsed panels) appear as a new user sees them. Dismiss or set them with steps before the first labelled step.
- The recorder runs Google Chrome through Playwright (`channel: 'chrome'`; `npx playwright install chrome` installs it). `HEADED=1` shows the browser.
- Frames are staged in the OS temp dir, never in the project. A failed take removes its footage and leaves `failed.json` with the command to run again. The video then fails to render with that message, so it never shows stale footage.

## Narrate

`videos/<slug>/narration.yaml` holds each beat's line, by beat id (`<beat>.<variant>` for a variant line):

```yaml
intro: Every gold table traces back to the raw files it came from.
```

`vibereel voice [video ...]` voices every line, or only the named videos' lines. It first reports every line, `unchanged` or `to voice` (once, however many videos say it), with the characters it will cost; without `ELEVENLABS_API_KEY` it stops there, having spent nothing. Each line becomes `.vibereel/tts/<hash8>.mp3` and `.json`. The JSON holds the text, word timings, provider, voice, model and ElevenLabs history item. `tts/<video>/takes.json` names each of the video's lines' take for the current config; the video plays that take and no other.

- `<hash8>` is from sha256 of the line after pronunciations, plus the provider, voice, model and settings (`takeName` in `/node`). Takes are shared across the project: a line several videos say (an intro in every audience cut) is voiced and paid once. An unchanged line is never voiced again, and reverting the config names the earlier take again for free.
- Takes from before they were shared, `tts/<video>/<key>-<hash8>.*`, have the same hash: `voice` moves them to `tts/<hash8>.*` and renames them in `takes.json`, for free.
- `--draft` uses macOS `say` (`SAY_VOICE`, `SAY_RATE`) for free. A draft is not made for a line whose named take is a paid take of the same text.
- `--preflight` checks the voice and plan without spending credits.
- `--restore <video>/<key>` downloads the current paid take's audio again from its history item, for 0 credits.

Configure the voice in `vibereel.config.yaml`:

```yaml
voice:
  id: $ELEVENLABS_VOICE_ID
  model: eleven_multilingual_v2
  settings: { stability: 0.5, similarity_boost: 0.8 }   # the API's names
  pronunciations: [{ string_to_replace: SQL, alias: sequel }]
```

Pronunciations become an ElevenLabs pronunciation dictionary, cached in `.vibereel/tts/pronunciation.json`. Only lines that contain a changed word are voiced again.

`vibereel captions [video ...]` writes a WebVTT file beside each current take, paged with `@remotion/captions`. Cue times are seconds of the take.

## Compose

A video is a Remotion composition. The example's `video.tsx`:

```tsx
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

## Review, render and master

```sh
pnpm vibereel review <video> [--changed] [--scene <0-1>]
pnpm vibereel review <video> --frame <n> ...
pnpm vibereel render <video> --preview
pnpm vibereel render [video ...] [--master]
pnpm vibereel master out/<video>.mp4 out/<video>.mastered.mp4
```

`review` is how an agent checks its film. It reads the video's preview (`render --preview`, rendered first when it is missing or older than any file in the project outside `node_modules/` and `out/`). FFmpeg's scene score picks the frames where the picture changes, by default above 0.05 (`--scene`), keeping the last frame of a burst of motion less than half a second long, plus the first and last frame. It extracts them at the preview's size and compares each by SSIM with the last review's still of the same frame. It writes:

- `out/review/<video>/<frame>.png`
- `index.json`: each frame's time, beat, narration line, and `new`, `changed` or `same`
- `sheet-1.jpg`, `sheet-2.jpg`, …: twelve stills a sheet, each labelled with its frame, time, status and line. With `--changed` the sheets hold only the frames that changed.

The last run moves to `previous/`. `review <video> --frame <n> ...` renders exact frames full size from the composition, to `out/review/<video>/frames/`, without a preview. On the databox film (70 s, 2100 frames, its UI as `Live` components, 14 cores), `render --preview` took 5 min 21 s against about 16 min for the full render. `review` then took 4 s for 24 frames on two sheets. After a one-word title edit, it marked one frame, that title's, as changed.

A render's tabs are Remotion's concurrency, half the cores by default. Set `Config.setConcurrency()` in `remotion.config.ts` to what `pnpm exec remotion benchmark` finds best: on the databox film, 3 of 14 cores rendered faster than 7 or 14.

`render` bundles the project once with Remotion's CLI (so `remotion.config.ts` applies) and renders each named video, or every video version `remotion.ts` registers, to `out/<video>.mp4`. With `--master` it then masters each. `master` normalises loudness to -16 LUFS integrated and -1.5 dBTP with a two-pass FFmpeg `loudnorm`, and copies the picture.

## The library

| Entry | Contains | Runs in |
| --- | --- | --- |
| `@lakeshore-labs/vibereel` | where the generated files are and their types (`events.json`, voice takes); the config and narration schemas (zod/mini) | browser and Node |
| `/parts`, `/composition`, `/film`, `/style`, `/timeline`, `/theme`, `/components/<name>` | parts, compositions, cue timing, style | browser and Node |
| `/studio` | `BleedStudio`, `LiftStudio` and their shot schemas, for Studio's props panel | browser (Studio) |
| `@lakeshore-labs/vibereel/node` | the recorder and step runner, sign-in, voice, captions, render, review, master, `readRecording`, the CLI; the schemas of recording files, `events.json` and voice takes | Node |

The browser entries reach no Node built-in, Playwright or ElevenLabs, and read no `process.env`. `tests/boundary.test.mjs` bundles them with esbuild for the browser to enforce it, and checks that what a Player bundles (all but `/studio`) has no Mediabunny or full zod. `tsconfig.json` type-checks them without Node's types. The build writes JSON Schemas for the config, recordings, includes and narration to `dist/`, for editor autocomplete.

## What we adopted

| Upstream | Used for | Licence |
| --- | --- | --- |
| [Remotion](https://www.remotion.dev) (`remotion`, `captions`, `google-fonts`, `layout-utils`, `mac-cursors`, `sfx`, `zod-types`) | Composition, rendering, Studio, footage playback, captions, fitted titles, cursor, click sound | [Remotion License](https://www.remotion.dev/docs/license): free for individuals and companies of up to 3 people; a larger company needs a [company licence](https://www.remotion.dev/docs/license/pricing). |
| [Playwright](https://playwright.dev) | Recording (`page.screencast`), masking, sign-ins | Apache-2.0 |
| [webreel](https://github.com/vercel-labs/webreel) | The recording step vocabulary (`click`, `type`, … `text`/`selector`/`within`, `label`, `include`) | Apache-2.0 |
| [zod](https://zod.dev), [yaml](https://eemeli.org/yaml) | Every file's schema and JSON Schema; reading YAML | MIT, ISC |
| [ElevenLabs SDK](https://github.com/elevenlabs/elevenlabs-js) | Speech with character timings, pronunciation dictionaries, history downloads | MIT; the API is paid per character |
| [snapcn](https://snapcn.dev) (`screen-recording`, `cursor-track`, `word-captions`, `phone-frame`, `pulsing-border`, vendored in `src/components/snap-cn` with `src/lib/snap-cn-ui`) | Camera track, cursor, captions, phone frame, pulsing border | MIT (free components) |
| [OpenScreen](https://github.com/getopenscreen/openscreen) zoom planner, ported to `src/auto-camera.ts` | `camera="auto"`, `autoCamera` | MIT, © 2025 Siddharth Vaddem, © 2025–2026 OpenScreen contributors (notice kept in the file) |
| [Paper Shaders](https://github.com/paper-design/shaders), [culori](https://culorijs.org), [Lucide](https://lucide.dev) | `pulsing-border`, snapcn colours, the address bar icon | Apache-2.0, MIT, ISC |

## Work on the library

```sh
pnpm install --frozen-lockfile
pnpm build
pnpm typecheck
pnpm lint && pnpm knip && pnpm dup
pnpm test
```

The integration tests use Google Chrome and FFmpeg; Remotion downloads its own headless browser for the render tests. To try a build in a project, run `pnpm pack` and install the tarball there.
