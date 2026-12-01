# Video Vibe

Video Vibe makes product films from reusable scenes. A project supplies its browser actions, scene compositions, brand, narration, and audience cuts. Shared code records the browser with Playwright, generates narration and word timings, and assembles the cuts for Remotion Studio, MP4 export, or an embedded player.

## Start a film in your product repository

Install the private tool with Node 22.18 or newer, pnpm 10 and Git access to Lakeshore-Labs/video-vibe. From a Video Vibe checkout:

```sh
pnpm install --frozen-lockfile
pnpm new /path/to/your-product/film
```

If Video Vibe is already installed as a dependency of your product, run `pnpm exec video-vibe new ./film --name "Product"` there. The destination must be a new directory. The generator copies the [film template](templates/film), including its Remotion entry point, brand, and an example beat. Its package manifest depends on Video Vibe from private Git. Commit the generated lockfile to pin the resolved revision.

In the generated directory:

```sh
pnpm install
pnpm studio
pnpm render tour out/tour.mp4
```

Edit `brand.json`, define scenes in `src/beats.tsx`, and list their IDs in `src/versions.ts`. A version can select an alternate narration with an entry such as `ask:standalone`. The film’s source, footage, narration and rendered output belong to that product.

## Use the library directly

A Remotion project can use Video Vibe directly in `src/index.tsx`. This example uses a system font and runs without footage or voice credentials.

```tsx
import { registerRoot } from 'remotion'
import { beat } from '@lakeshore-labs/video-vibe/film'
import { createComposition } from '@lakeshore-labs/video-vibe/composition'
import { Headline } from '@lakeshore-labs/video-vibe/parts'
import { createFilmStyle } from '@lakeshore-labs/video-vibe/style'

const style = createFilmStyle({ fps: 24, palette: { accent: '#2764ca' } })
const intro = beat('intro', 'Introduction', '', () => [{
  len: style.sec(3),
  el: <Headline lines={['Meet *Atlas*']} x={96} y={250} />,
}], [])
const { Compositions } = createComposition({ beats: { intro }, versions: { tour: ['intro'] }, style })
registerRoot(Compositions)
```

Run `pnpm exec remotion studio src/index.tsx` to preview or `pnpm exec remotion render src/index.tsx tour out/tour.mp4` to encode the cut. An embedded Remotion Player can use `Video` and `metadata` from the same `createComposition` result. The project owns its media directory, cut IDs, and any additional compositions.

## snapcn components

Video Vibe ships five [snapcn](https://snapcn.dev) components because its own parts use them: `screen-recording`, `cursor-track`, `word-captions`, `phone-frame` and `pulsing-border`. Import them as `@lakeshore-labs/video-vibe/components/<name>`. snapcn is a shadcn registry, so add any other component to the film as source you own:

```sh
npx shadcn@latest add @snapcn/text-reveal
```

The shadcn CLI needs a `components.json` in the film and an `@/` alias in both `tsconfig.json` (`"paths": { "@/*": ["./src/*"] }`) and `remotion.config.ts` (a webpack `resolve.alias` for `@`). Remotion is not a framework `shadcn init` recognises, so write `components.json` by hand as shown in [snapcn's installation guide](https://snapcn.dev/docs/getting-started/installation). The command copies the component into `src/components/snap-cn/` with the `lib/snap-cn-ui` core it paints from. The namespace is `@snapcn`, one word. The full list of names is at <https://snapcn.dev/llms.txt>.

## Record a beat

Run these commands in the generated film directory. Install FFmpeg (including `ffprobe`) for recording, importing, and extracting stills. The recorder captures with Playwright's [`page.screencast`](https://playwright.dev/docs/api/class-screencast) at 60 fps, which also needs Playwright's own FFmpeg build once: `pnpm exec playwright install ffmpeg`. Its frame timestamps place clicks and marks on the footage's clock, and the take is re-encoded to H.264 at `public/<id>/footage.mp4`. A take with `redact` targets is captured as masked screenshots instead, because the screencast cannot mask. The recorder uses installed Google Chrome when found. Set `CHROME_PATH` for a specific executable or `CHROME_CHANNEL` for a Playwright channel. Set `HEADED=1` to watch a take, or `CDP_URL=http://127.0.0.1:9333` to reuse the first tab of a browser started with remote debugging.

For an authenticated app, save a session, inspect the page's accessible roles and names, then record with that session.

```sh
pnpm exec video-vibe login https://app.example/login --user editor
pnpm exec video-vibe explore https://app.example/runs --state auth/editor.json
HOST_ORIGIN=https://app.example PLAYWRIGHT_STORAGE_STATE=auth/editor.json pnpm record demo
```

Interactive login opens Chrome. Complete sign-in and press Enter in the terminal to save `auth/editor.json`. Use `--persona editor` for a separate file name when `--user` is an email address. For unattended login, pass `--flow scripts/login.mjs --pw-env DEMO_PASSWORD`. Export an async default function receiving `{ page, context, url, user, password }` from the project-relative module. Return once sign-in succeeds. The password comes from the named environment variable.

A recording lives in `beats/<id>/record.mjs`. Set `HOST_ORIGIN` or configure `videoVibe.origin` in the film's package.json. Here a precondition checks the demo row and the recording waits for the run it triggered.

```js
export async function setup({ page, origin, redact }) {
  await page.goto(new URL('/runs', origin).href)
  await redact(page.getByRole('region', { name: 'Account details' }))
}

export async function expect({ page }) {
  await page.getByRole('row', { name: /Demo project/ }).waitFor()
}

export default async function run({ page, click, waitForNew, settle, mark, wait }) {
  await settle()
  mark('ready')
  const results = page.getByRole('row', { name: /Succeeded/ })
  await waitForNew(results, () => click(page.getByRole('button', { name: 'Run' }), 'start'))
  await settle()
  mark('result')
  await wait(1000)
}
```

`setup` and `expect` run before capture. A thrown error or `false` from `expect` fails the take. Register each `redact(locator)` on a persistent, already present container during either hook. Masking covers the matched region in newly captured frames. Earlier recordings and copies of the same information elsewhere need separate handling. A failed take removes stale footage and events and leaves a retry instruction in `public/<id>/failed.json`.

`waitForNew(locator, trigger, { key, timeout })` snapshots matching rows before running the trigger and returns the first new or changed match. The identity attribute defaults to `id`, and the timeout defaults to 15000 ms. Use a stable row attribute when results share text. `click` reports the first three matches of an ambiguous locator so you can narrow it.

## Import and review footage

```sh
pnpm exec video-vibe import archived archive.mp4 --mark ready=1.2 --mark result=6.8
pnpm exec video-vibe contact archived
pnpm exec video-vibe contact --composition tour
```

Import takes a fresh beat ID, copies the MP4 to `public/<id>/footage.mp4`, and writes `events.json` with its dimensions, duration, and marks in recording seconds. It refuses to overwrite an existing capture. New recordings and imports expose the first mark as `cutIn` (zero for an unmarked take). Use `recorded.cutIn ?? 0` when reading older recordings.

Open the printed `index.html` to review numbered PNGs at every recording mark, including legacy marks, or at every part start in a composition. Each run creates a new directory under `out/contact/`. Use `--out <parent>` for another output location or `--entry src/index.ts` for a custom composition entry point. Contact, import, and login accept `--project <dir>` when run outside the film.

## Compose and narrate

`Shot` shows a whole recording. `Panel` crops a region in recording coordinates. Inside a beat's parts function with a loaded `recorded`, this part plays from the first mark, changes its caption at another mark, and holds its final picture for two tempo-scaled seconds.

```tsx
const from = recorded.cutIn ?? 0
const to = recorded.duration
const at = style.atRec(from, recorded)
return [{
  len: style.shotLen(from, to, 0),
  endHoldFrames: style.hold(2),
  caption: [{ at: 0, line: 'Project runs' }, { at: at('result'), line: 'Run completed' }],
  captionAccent: false,
  el: <Shot id="demo" rec={recorded} from={from} to={to} holdSeconds={0}
    box={{ x: 96, y: 120, w: 1500 }}
    redact={[{ x: 25, y: 35, w: 120, h: 24, color: '#fafafa' }]} />,
}]
```

Caption cue positions are part-relative frames. `at(4.2)` converts a recording second, and `style.sec(1.5)` converts seconds from the part start. `Shot.holdSeconds` and the third argument to `shotLen` take tempo-scaled seconds and default to the project's UI hold. `Part.endHoldFrames` adds frames, freezes the last picture, and suppresses its exit. For a comparison, pass two full-stage clips or panels to `<SideBySide left={before} right={after} separator="=" values={[oldValue, newValue]} />`. The separator and highlighted values are optional. For review tooling, read `props.segments` from the resolved composition metadata. Each entry contains the beat ID, optional variant, absolute `startFrame`, and ordered absolute part starts in `parts`.

### Full-bleed shots

`Bleed` fills the whole frame with a recording under a camera. `Lift` floats regions of one recording frame on a labelled card, `Marker` highlights a region, and `EndDim` darkens an end frame under lifted cards. Everything is in the recording's coordinates (events.json `size`, divided by `scale`). `page` is the rect to show, for example the recording without its browser chrome. It fills the frame's width, and below a shorter page a flat `fill` colour continues it. Covers (`redact`), markers and the click cursor from events.json sit inside the camera's transform, so they stay on their pixels as it moves. `clips` play stretches of the recording back to back to skip dead time, and the last clip holds its final frame. `camera` is snapcn screen-recording's declarative track with the focus in recording coordinates: `{ at, duration, zoom, x, y }`, where `at` and `duration` are part frames. It opens wide unless a move starts at frame 0.

```tsx
const clips: Clip[] = [[2.1, 4.9], [21.9, 23.6]]
const at = style.atRec(clips[0][0], recorded)
return [{
  len: clipsLength(clips, style.FPS) + style.hold(2), keep: true,
  el: <Bleed src="docs" rec={recorded} clips={clips} page={{ x: 0, y: 87, w: 1920, h: 993 }} fill="#0a0a0a"
    camera={[{ at: at('ready'), zoom: 2, x: 590, y: 440 }, { at: at(4.4), zoom: 1 }]}
    redact={[{ x: 1878, y: 90, w: 40, h: 41, color: '#0a0a0a' }]}
    marks={[{ x: 586, y: 407, w: 302, h: 22, at: at(3.3) }]} />,
}, {
  len: style.sec(3), exit: 'none',
  el: <>
    <Bleed src="docs" rec={recorded} clips={[[12, 12]]} page={{ x: 0, y: 87, w: 1920, h: 993 }} cursor={false} />
    <EndDim />
    <Lift src="docs" rec={recorded} t={12} label="The figure" box={{ x: 700, y: 330, w: 560 }} at={style.sec(0.3)}
      pieces={[{ x: 1352, y: 853, w: 262, h: 22 }, { x: 496, y: 599, w: 46, h: 15, py: 30 }]} />
  </>,
}]
```

`camera="auto"`, or `autoCamera(recorded, { fps: style.FPS, clips, page })` for a track to edit, plans the camera from the clicks in events.json. It uses the planner ported from [OpenScreen](https://github.com/getopenscreen/openscreen) (MIT). The shot opens wide for 2.5 s. Clicks within 3 s of each other that fit in one frame share a zoom of 1.25×, 1.5× or 1.8×, fully in 0.5 s before the first click and held at least 1.8 s. Two zooms always have at least 1.5 s of wide shot between them, and the shot is back to wide a second before it ends.

The click cursor is snapcn's cursor track drawing `@remotion/mac-cursors`' macOS arrow. For a click sound, set `sound: { click: 0.6 }` in `createFilmStyle`: `@remotion/sfx`'s `mouseClick` then plays at that volume as each click lands. It is off by default because the sound is fetched from remotion.media at render time.

To tune a shot by hand, register it as its own Studio composition. Its props panel is a form built from `bleedSchema` (or `liftSchema`), zod schemas with `@remotion/zod-types`' colour picker. Clips, page, camera moves, covers and markers are fields, and the preview follows each edit. Copy the values back into the beat when they look right:

```tsx
import { BleedStudio, LiftStudio } from '@lakeshore-labs/video-vibe/composition'

registerRoot(() => <>
  <Compositions />
  <BleedStudio id="tune-docs" style={style} defaultProps={{ src: 'docs', clips: [[2.1, 4.9]], page: { x: 0, y: 87, w: 1920, h: 993 }, camera: [] }} />
  <LiftStudio id="tune-figure" style={style} defaultProps={{ src: 'docs', t: 12, pieces: { x: 1352, y: 853, w: 262, h: 22 }, box: { x: 700, y: 330, w: 560 } }} />
</>)
```

The recording's `events.json` is loaded for the preview, and the shot lasts its clips plus a two-second hold unless you pass `durationInFrames`. `BleedProps` and `LiftProps` are inferred from the same schemas.

For an imported 3840 px recording authored in 1920 px coordinates, pass `scale={2}`. `clipsLength`, `recordingTime` and `shotFrame` convert between clips and part frames. For a framed window over the backdrop instead, use `Shot`.

### Fonts and narration

The template passes `brand.json`'s `font.display` and `font.mono` into `createFilmStyle`. Default system fonts work offline. For a named face such as Inter, the composition uses a registered CSS face, an installed face, or Google Fonts and reports a load failure. Register a project-owned `@font-face` for a portable offline film. An explicit CSS font stack uses the browser's fallback order.

`Headline` and `Title` keep each line on one line and set a line no larger than fits. The width is `w` (for `Title`, the frame inside its margins) or, for a headline placed at `x`, up to the right margin. `@remotion/layout-utils`' `fitText` gives the size, and `measureText` corrects it for fonts with optical sizes.

Write narration in `beats/<id>/vo.txt` or `vo.<variant>.txt`. A part's `say` cues align the audio, and `caption: true` shows its spoken words. The cues must cover the line in order. They are matched to the voice's word timings ignoring case, punctuation and how numbers are written, and a phrase that is not found fails the render with the beat and phrase named rather than dropping the beat's audio. Generate or check the selected provider from the film directory.

```sh
pnpm voice demo --draft
pnpm voice --preflight
pnpm voice demo
```

Drafts use macOS `say`, FFmpeg and `ffprobe`, with measured sentences and estimated word timings. Set `SAY_VOICE` or `SAY_RATE` to change the draft voice or speed. Draft and paid runs write the same active audio, transcript, and metadata files for the selected beat or variant. Draft mode reuses a complete paid or legacy take for the same line. If the line changed or files are missing, a successful draft becomes the active take. For ElevenLabs, set `ELEVENLABS_API_KEY` and configure `voice.id` and `voice.model` in `brand.json` (`voice.transcribe` is no longer used). `voice.settings` keeps the API's names, such as `similarity_boost`; a misspelt key fails. Video Vibe calls ElevenLabs through the official SDK, [`@elevenlabs/elevenlabs-js`](https://github.com/elevenlabs/elevenlabs-js), which retries rate limits and server errors with backoff. Each line is one `textToSpeech.convertWithTimestamps` call: word timings come from its character `alignment`, which is keyed to the text as written, so a line with "99" keeps "99" in its timings and captions. `vo.json` records the take's `history` item. If the MP3 is lost, `pnpm voice --restore demo` downloads it again with `history.getAudio` for 0 credits and keeps the existing timings.

To fix how the voice says a word, list aliases in `brand.json`:

```json
"voice": { "id": "…", "model": "eleven_multilingual_v2",
  "pronunciations": [{ "string_to_replace": "SQL", "alias": "sequel" }] }
```

The first paid run creates an ElevenLabs [pronunciation dictionary](https://elevenlabs.io/docs/api-reference/pronunciation-dictionaries/create-from-rules) from them and caches its id and version in `pronunciation.json` beside `brand.json`; commit it so the team shares one dictionary. Changed rules replace the dictionary's rules as a new version. Every speech request passes the dictionary as a `pronunciationDictionaryLocators` entry. Only lines containing a changed word are generated again. The key needs pronunciation dictionary write access as well as text to speech. Preflight checks the voice and subscription without spending credits. Speech permission is checked during generation.

A beat's music cue (`public/<id>/music.mp3` with `music.json`) ducks under the narration's words through its volume callback. It drops to `sound.ducked` while a word is spoken and ramps over `sound.duck` seconds. Words closer than two ramps share one dip, so the music stays down through a breath and rises in a real pause.

For subtitles or an accessible player, `pnpm exec video-vibe captions demo` (or `demo:short`) writes `public/demo/captions.vtt` (`captions.short.vtt`) from the voice timings. The words become `@remotion/captions` `Caption`s, the same type the library uses internally, and are paged with its `createTikTokStyleCaptions`: a new cue after 3 s, at a 0.6 s pause, and at each sentence end. Cue times are seconds of the beat's `vo.mp3`, not of a cut that places the narration later.

### Master the loudness

Before publishing a render, normalise its sound:

```sh
pnpm render tour out/tour.mp4
pnpm exec video-vibe master out/tour.mp4 out/tour.mastered.mp4
```

`master` runs the system FFmpeg's [`loudnorm`](https://ffmpeg.org/ffmpeg-filters.html#loudnorm) filter in two passes to -16 LUFS integrated, -1.5 dBTP true peak and a loudness range of 11 LU. The first pass measures, and the second applies one linear gain from those measurements, so narration over ducked music keeps its dynamics. The picture is copied untouched and the audio is re-encoded as 48 kHz AAC. If the mix's range is wider than 11 LU, or the gain would push peaks past -1.5 dBTP, loudnorm compresses dynamically instead and `master` warns. Even out `sound.music` and `sound.ducked` and master again.

## What we adopted

Video Vibe adds a thin layer: beats, versions, recording with Playwright, narration and the parts above. The rest comes from upstream projects.

| Upstream | Used for | Licence |
| --- | --- | --- |
| [Remotion](https://www.remotion.dev) (`remotion`, `@remotion/captions`, `@remotion/google-fonts`) | Composition, rendering, the `Caption` type, caption paging, fonts | [Remotion License](https://www.remotion.dev/docs/license): free for individuals and companies of up to 3 people. A company with more than 3 employees needs a [company licence](https://www.remotion.dev/docs/license/pricing). |
| [`@remotion/media`](https://www.remotion.dev/docs/media/video) | `<Video>` plays footage in `Bleed`, `Lift`, `Panel` and `Shot`; it falls back to `<OffthreadVideo>` on an error | Remotion License, as above |
| [`@remotion/mac-cursors`](https://www.remotion.dev/docs/mac-cursors) | The macOS arrow in the cursor track | Remotion License, as above |
| [`@remotion/sfx`](https://www.remotion.dev/docs/sfx) | The optional `mouseClick` on cursor clicks (`sound.click`) | MIT |
| [`@remotion/layout-utils`](https://www.remotion.dev/docs/layout-utils) | `fitText` and `measureText`: titles never overflow | MIT |
| [`@remotion/zod-types`](https://www.remotion.dev/docs/zod-types) and [zod](https://zod.dev) | `bleedSchema`, `liftSchema` and Studio's props panel for `BleedStudio` and `LiftStudio` (`zColor`) | MIT |
| [snapcn](https://snapcn.dev) (`screen-recording`, `cursor-track`, `word-captions`, `phone-frame`, `pulsing-border` and their `lib/snap-cn-ui` core, vendored in `src/components/snap-cn` and `src/lib/snap-cn-ui`) | Camera track (`CameraMove`, `cameraPoseAt`), cursor motion, burned-in captions, phone frame, pulsing border. Two local changes: `screen-recording` plays `@remotion/media`'s `<Video>`, and `cursor-track` draws `@remotion/mac-cursors`' arrow. Other components are fetched with `npx shadcn@latest add @snapcn/<name>`. | MIT (free components) |
| [OpenScreen](https://github.com/getopenscreen/openscreen) zoom planner, ported to `src/auto-camera.ts` | `autoCamera` | MIT, © 2025 Siddharth Vaddem, © 2025–2026 OpenScreen contributors. The notice is kept in the file. |
| [ElevenLabs JS SDK](https://github.com/elevenlabs/elevenlabs-js) (`@elevenlabs/elevenlabs-js`) | Speech with character timings, history downloads, pronunciation dictionaries, preflight, typed errors and retries | SDK: MIT. The API: ElevenLabs terms, paid per character |
| [Playwright](https://playwright.dev) | Recording with `page.screencast` (1.59 or newer; 1.65 pinned), login and explore | Apache-2.0 |
| [FFmpeg](https://ffmpeg.org) (system install) | Encoding takes, draft voice, contact sheets, `master` (`loudnorm`) | LGPL/GPL, not bundled |
| [Paper Shaders](https://github.com/paper-design/shaders) (`@paper-design/shaders-react`) | `pulsing-border` | Apache-2.0 |
| [culori](https://culorijs.org) | snapcn colour helpers | MIT |
| [Lucide](https://lucide.dev) (`lucide-react`) | The address bar's lock icon | ISC |

## Work on the library

```sh
pnpm install --frozen-lockfile
pnpm build
pnpm typecheck
pnpm test
```

The integration tests use Chromium and FFmpeg. To distribute a build directly, run `pnpm pack` and install the resulting tarball in the consuming repository. The [external consumer test](tests/fixtures/film.tsx) shows a recording-backed composition.
