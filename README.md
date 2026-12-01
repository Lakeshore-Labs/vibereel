# Video Vibe

Video Vibe makes narrated product videos of real web apps. Playwright runs a recording file and captures the browser, ElevenLabs voices the narration, and the video itself is a Remotion composition in TSX built from Video Vibe's parts and any other component. [docs/design.md](docs/design.md) has the design and what comes next.

| What | Form | Run by |
| --- | --- | --- |
| A recording | `recordings/<name>.yaml`, [webreel](https://github.com/vercel-labs/webreel)'s step vocabulary | `video-vibe record` (Playwright) |
| Narration | `videos/<slug>/narration.yaml`, a line per beat | `video-vibe voice` (ElevenLabs, or macOS `say` for drafts) |
| Look, voice, defaults | `video-vibe.config.yaml` | the videos and the tools |
| The video | `videos/<slug>/video.tsx`, a Remotion composition | Remotion: Studio, `remotion render`, a Player |

Every file has a zod schema. The tools parse each file they read or write, and a bad file is named with its issue. A video reads the files the tools wrote as their types, and parses the config and narration with zod/mini, so a Player bundles no full zod.

## Start a project

Install with Node 22.18 or newer, pnpm 10, FFmpeg (with `ffprobe`) and Git access to Lakeshore-Labs/video-vibe. From a Video Vibe checkout, `pnpm install --frozen-lockfile && pnpm build`, then:

```sh
node scripts/cli.mjs init ../my-product-videos
```

If Video Vibe is already a dependency, run `pnpm exec video-vibe init [dir]`. `init` never overwrites a file. It writes:

```
video-vibe.config.yaml   theme, voice, defaults (fps, size, baseUrl: $APP_ORIGIN); $VAR from the environment or .env
remotion.ts              the Remotion entry: every video's compositions
remotion.config.ts       entry, public dir .video-vibe/, YAML imported as data, the @/ alias
modules.d.ts             types for YAML and asset imports
components.json          shadcn and snapcn components go to components/
assets/                  logo, fonts, music: imported by the videos
recordings/example.yaml  a recording; recordings/include/ holds shared steps
videos/example/          video.tsx and narration.yaml, plus one-off assets
.gitignore               node_modules/ .video-vibe/ .auth/ out/ .env .env.* (but not .env.example)
.env.example             ELEVENLABS_API_KEY, APP_ORIGIN
README.md                what goes where, and the commands
```

The tools generate the rest:

```
.video-vibe/captures/<recording>/raw.mp4, events.json   from video-vibe record
.video-vibe/tts/<hash8>.mp3, .json, .vtt                 voice takes, shared by every video, from video-vibe voice and captions
.video-vibe/tts/<video>/takes.json                       each of the video's lines' current take, from video-vibe voice
.auth/<name>.json                                       Playwright sign-ins (storageState)
out/                                                    renders
```

`.video-vibe/` is Remotion's public dir, so a video reads captures and takes with `staticFile()`. Sign-ins stay out of it, so they never reach a bundle, and the app's origin is `$APP_ORIGIN` in `.env`, so it is in neither the repo nor a video. Authored files go in Git; generated ones do not.

In the project, `pnpm install` also installs the agent skills: `make-film` from this package, plus the Remotion, snapcn and ElevenLabs skills this package declares in its `skills` field (pinned commits). The [skills CLI](https://www.npmjs.com/package/skills) (`skills experimental_sync`) links them into `.claude/skills` and `.agents/skills` and records them in `skills-lock.json`.

```sh
pnpm install
pnpm exec playwright install chrome ffmpeg
pnpm record recordings/example.yaml
pnpm voice --draft
pnpm studio
pnpm render example out/example.mp4
```

## Record

A recording file is what Playwright opens and does while it records:

```yaml
# yaml-language-server: $schema=../node_modules/@lakeshore-labs/video-vibe/dist/recording.schema.json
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

`video-vibe record recordings/<name>.yaml ...` runs each file in Chrome and writes `.video-vibe/captures/<name>/raw.mp4` (60 fps) and `events.json`. The events are each step's start and end in recording seconds, with its action, label and target rect, and each click's point. A step that acts on a target starts when the target is visible and scrolled into view, just before the action, so a click's time and point are where it happens on screen. A video places its camera and highlights from them.

- Steps are webreel's: `click`, `type`, `key`, `scroll`, `hover`, `moveTo`, `drag`, `select`, `wait`, `navigate` and `pause` (not `screenshot`: a still of the page would bypass redaction; take stills from the footage). Targets are `text`, `selector` and `within`. Each step can take a `label`, a `delay` (ms after it) and a `description`. A selector is a Playwright selector.
- Our additions:
  - `wait.reload` reloads the page every that many ms while it waits, for a page that does not update itself.
  - `redact` masks every element a selector matches, in every captured frame.
  - `expect` checks the page after the steps. The results land in `events.json` `expects`, and a failure is reported.
- Sign-in: save a session with `npx playwright codegen --save-storage=.auth/editor.json <url>` (sign in, SSO included, then close the window), and name it with `auth: editor`. Save it again when the session expires: a take that lands on a login page has an expired one.
- Each take starts in a fresh browser session, so first-visit tips, cookie banners and remembered UI state (zoom, collapsed panels) appear as a new user sees them. Dismiss or set them with steps before the first labelled step.
- The recorder runs Google Chrome through Playwright (`channel: 'chrome'`; `npx playwright install chrome` installs it). `HEADED=1` shows the browser.
- Frames are staged in the OS temp dir, never in the project. A failed take removes its footage and leaves `failed.json` with the command to run again. The video then fails to render with that message, so it never shows stale footage.

## Narrate

`videos/<slug>/narration.yaml` holds each beat's line, by beat id (`<beat>.<variant>` for a variant line):

```yaml
intro: Every gold table traces back to the raw files it came from.
```

`video-vibe voice [video ...]` voices every line, or only the named videos' lines. It first reports every line, `unchanged` or `to voice` (once, however many videos say it), with the characters it will cost; without `ELEVENLABS_API_KEY` it stops there, having spent nothing. Each line becomes `.video-vibe/tts/<hash8>.mp3` and `.json`. The JSON holds the text, word timings, provider, voice, model and ElevenLabs history item. `tts/<video>/takes.json` names each of the video's lines' take for the current config; the video plays that take and no other.

- `<hash8>` is from sha256 of the line after pronunciations, plus the provider, voice, model and settings (`takeName` in `/node`). Takes are shared across the project: a line several videos say (an intro in every audience cut) is voiced and paid once. An unchanged line is never voiced again, and reverting the config names the earlier take again for free.
- Takes from before they were shared, `tts/<video>/<key>-<hash8>.*`, have the same hash: `voice` moves them to `tts/<hash8>.*` and renames them in `takes.json`, for free.
- `--draft` uses macOS `say` (`SAY_VOICE`, `SAY_RATE`) for free. A draft is not made for a line whose named take is a paid take of the same text.
- `--preflight` checks the voice and plan without spending credits.
- `--restore <video>/<key>` downloads the current paid take's audio again from its history item, for 0 credits.

Configure the voice in `video-vibe.config.yaml`:

```yaml
voice:
  id: $ELEVENLABS_VOICE_ID
  model: eleven_multilingual_v2
  settings: { stability: 0.5, similarity_boost: 0.8 }   # the API's names
  pronunciations: [{ string_to_replace: SQL, alias: sequel }]
```

Pronunciations become an ElevenLabs pronunciation dictionary, cached in `.video-vibe/tts/pronunciation.json`. Only lines that contain a changed word are voiced again.

`video-vibe captions [video ...]` writes a WebVTT file beside each current take, paged with `@remotion/captions`. Cue times are seconds of the take.

## Compose

A video is a Remotion composition. The example's `video.tsx`:

```tsx
import { configSchema, narrationSchema } from '@lakeshore-labs/video-vibe'
import { createComposition } from '@lakeshore-labs/video-vibe/composition'
import { beat } from '@lakeshore-labs/video-vibe/film'
import { Bleed, Title } from '@lakeshore-labs/video-vibe/parts'
import { createFilmStyle, styleSchema } from '@lakeshore-labs/video-vibe/style'
import config from '../../video-vibe.config.yaml'
import narrationFile from './narration.yaml'

// The video reads only what it renders from the config, the theme and the frame defaults, so the voice settings stay
// out of the bundle; the app's origin is $APP_ORIGIN, from .env, which the video never reads.
const theme = styleSchema.parse(config.theme)
const { fps, size } = configSchema.shape.defaults.parse(config.defaults)
const narration = narrationSchema.parse(narrationFile)
const style = createFilmStyle({ ...theme, fps })

// One beat: a title, then the recording full bleed while the line is said over it. `recs` holds each recording the
// beat names (here `example`, from .video-vibe/captures/example/events.json) once it is recorded.
const example = beat('example', 'Example', narration.example, ({ recs }) => {
  const rec = recs.example
  return [
    { len: style.sec(2.5), el: <Title eyebrow="Video Vibe" lines={['An *example* page']} /> },
    ...(rec ? [{ len: style.sec(rec.duration), say: narration.example, keep: true, el: <Bleed src="example" rec={rec} camera="auto" /> }] : []),
  ]
}, ['example'])

// `video` is this directory's name: .video-vibe/tts/example/takes.json names its current voice takes.
export const { Compositions } = createComposition({ video: 'example', beats: { example }, versions: { example: ['example'] }, style, output: size })
```

- `beat(id, title, line, parts, recordings, variants?)`: `parts` returns the beat's parts. `recs` holds each named recording's `events.json` once it is recorded.
- A part's `say` phrases are the line, in order. Each plays from the take where it is said, and the part lasts as long as its words. A phrase the take does not say fails the render, naming the beat and the phrase.
- The beat plays the take `tts/<video>/takes.json` names for its line, while that take says it.
- `createComposition({ video, beats, versions, style, output })` registers one composition per version, and one per beat alone, `<video>-beat-<id>` (`<video>-beat-<id>-<variant>` with a variant line), in a Studio folder named `<video>`. Several videos can share a beat: each registers its own. `video` is the video's directory name, whose current takes `tts/<video>/takes.json` names.

The parts:

- `Bleed`, `Lift` and `Panel` take a recording's name as `src`, or a still: an image imported from `assets/` (`import catalog from '../../assets/catalog.png'`), or a path in `.video-vibe/`.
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
- `Shot`, `Panel` and `SideBySide` frame a recording as a window or a card.

`BleedStudio` and `LiftStudio` (from `/studio`, Studio only) register one shot with its zod schema, so Studio's props panel edits its clips, camera, covers and marks live.

Every coordinate is in recording CSS px (`events.json` `size`). Part times are frames: `style.sec(s)`, `style.atRec(from, rec)` and `shotFrame(clips, fps, t)` convert from seconds.

Any other component works too, because a video is plain Remotion. snapcn components install with `npx shadcn@latest add @snapcn/<name>` into `components/` (via `components.json` and the `@/` alias). The full list of names is at <https://snapcn.dev/llms.txt>.

The theme in `video-vibe.config.yaml` is `createFilmStyle`'s options: `mode`, `font`, `palette`, `tempo`, `pace`, `sound` and `cue`. Music ducks under each spoken word.

## Render and master

```sh
pnpm exec remotion render <video> out/<video>.mp4
pnpm exec video-vibe master out/<video>.mp4 out/<video>.mastered.mp4
```

`master` normalises loudness to -16 LUFS integrated and -1.5 dBTP with a two-pass FFmpeg `loudnorm`, and copies the picture.

## The library

| Entry | Contains | Runs in |
| --- | --- | --- |
| `@lakeshore-labs/video-vibe` | where the generated files are and their types (`events.json`, voice takes); the config and narration schemas (zod/mini) | browser and Node |
| `/parts`, `/composition`, `/film`, `/style`, `/timeline`, `/theme`, `/components/<name>` | parts, compositions, cue timing, style | browser and Node |
| `/studio` | `BleedStudio`, `LiftStudio` and their shot schemas, for Studio's props panel | browser (Studio) |
| `@lakeshore-labs/video-vibe/node` | the recorder and step runner, voice, captions, master, `readRecording`, the CLI; the schemas of recording files, `events.json` and voice takes | Node |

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
