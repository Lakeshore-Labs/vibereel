---
name: make-film
description: Use when making or changing a product film with Video Vibe — a new project, a new beat, re-recording a beat, narration, music, an audience version or a render. Covers the script → storyboard → record → compose → voice → versions → render workflow and its conventions.
---

# Make a film with Video Vibe

A film is a library of **beats** mixed into **versions**, each an ordered list of beat IDs for an audience. Every beat also renders alone as `beat-<id>`. Create a film inside its product repository with `pnpm exec video-vibe new ./film --name "Product"`. Run the following commands in the generated film directory.

## Script and storyboard

1. In `script.md`, write the audience, the one-line pitch, and the story in acts. Give each beat a `Screen:` description and a `VO:` line.
2. In `storyboard.md`, make one row per beat with Beat, Shot, Motion, and Parts. Name the parts the beat needs, such as `Bleed`, `Shot`, `Panel`, `Lift`, `Headline`, or a snapcn scene. Get the user's review of the script and storyboard before recording.

## Prepare the capture

- For a logged-in app, run `pnpm exec video-vibe login <url> --user <name> --persona editor`, sign in in Chrome, and press Enter to save `auth/editor.json`. Set `PLAYWRIGHT_STORAGE_STATE=auth/editor.json` for the take. For an unattended login, add `--flow scripts/login.mjs --pw-env DEMO_PASSWORD`. The project-relative module exports an async default function receiving `{ page, context, url, user, password }`.
- Run `pnpm exec video-vibe explore <url> --state auth/editor.json` to inspect accessible roles and names. Omit the state for a public page. Choose locators by role and accessible name. When a click matches several elements, use the reported matches to narrow it. Use `.first()` when the first match is the intended target.
- Record one persona per take. For a two-persona scene, record two beats or compose one beat with both recordings in `sources`.
- Recording uses installed Google Chrome when available. Use `CHROME_PATH` for an executable, `CHROME_CHANNEL` for a Playwright browser channel, or `HEADED=1` to watch. To reuse a signed-in Chrome, start it with `--remote-debugging-port=9333 --user-data-dir=<dir>` and set `CDP_URL=http://127.0.0.1:9333`. Takes use its first tab.

## Record or import

Write `beats/<id>/record.mjs` with a default async function receiving `act`. Use `act.origin` for the target and environment variables for project-specific values.

1. Export `async function setup(act)` for navigation, sign-in, and dismissing dialogs before the clock starts. Export `async function expect(act)` to verify the exact data needed by the storyboard. It runs after setup. Throw or return `false` to fail a missing precondition.
2. To exclude a region from the source footage, call `await act.redact(locator)` in setup or expect, with a persistent container that already exists. Mask every visible copy of the information. The mask applies to those targets in this take. Copies elsewhere and historical footage need separate handling.
3. In the default function, use `act.click(locator, name)` and `act.type(locator, text)` to log cursor positions. For a new result, use `await act.waitForNew(rows, () => act.click(runButton), { key: 'data-row-id', timeout: 30000 })`. It takes a baseline before the trigger and returns a locator for a new or changed row. Omit the options to use the row's `id` and a 15-second timeout.
4. Use `await act.settle()` before each `act.mark('moment')`. Settle waits for network quiet and common loading indicators to clear. It also accepts a target locator and `{ quiet, timeout }` in milliseconds. Leave enough time to read each state, typically 0.8–3 seconds using `act.wait(ms)`.
5. Run `HOST_ORIGIN=<url> pnpm record <id>` with the desired storage state. The outputs are `public/<id>/footage.mp4` and `events.json`. A failed take invalidates stale outputs and leaves retry instructions in `public/<id>/failed.json`.

For terminal footage, export `terminal = true` and call `await act.sh(command, { wait: 1200 })` in the default function. It types the command, streams plain-text output from a piped shell, logs a shell event, and returns `{ code, output }`. Optional `cwd` and `name` set the working directory and event label. Use command flags that produce readable plain text.

For an existing MP4, run `pnpm exec video-vibe import archived path/to/demo.mp4 --mark ready=1.2 --mark result=6.8`. Use a fresh beat ID. The importer reads duration and display dimensions, copies the MP4, and writes the recording metadata. For recorded and imported footage, `cutIn` is the first mark in recording seconds, or zero when there are no marks. Read older files with `recorded.cutIn ?? 0`.

## Review and compose

Run `pnpm exec video-vibe contact <id>` and open the printed HTML contact sheet. Inspect every mark's PNG for the intended state, readable text, and masked details. Re-record a take that shows a spinner, error, login page, or the wrong result. Existing marks in older recordings work too.

A beat's parts function returns `Part[]`. Register it in `src/beats.tsx` with `beat(id, title, line, parts, sources?, variants?)`.

- Keep on-screen text and URLs in a `copy` object, product values in `data/`, and colors, fonts, durations, and pace in the project theme. `*word*` accents a headline word. The template reads `brand.json`'s `font.display` and `font.mono`. Named families use registered CSS faces, installed fonts, or Google Fonts. Generic system defaults work offline.
- Video Vibe ships only the snapcn components its parts use (`screen-recording`, `cursor-track`, `word-captions`, `phone-frame`, `pulsing-border`, imported from `@lakeshore-labs/video-vibe/components/<name>`). For any other snapcn scene, add it to the film with `npx shadcn@latest add @snapcn/<name>`. That needs a hand-written `components.json` and an `@/` alias in `tsconfig.json` and `remotion.config.ts`; see the README and <https://snapcn.dev/docs/getting-started/installation>. Use only names listed at <https://snapcn.dev/llms.txt>.
- Show the UI directly. Use `Shot` with `url` for a page and `Panel` to lift a region as a card. Footage `from`, `to`, and camera `t` are recording seconds. Establish the whole screen before an eased push.
- For a full-frame shot, use `Bleed`: `page` crops the browser chrome (recording px), `fill` continues a short page, `clips: [[from, to], …]` skip dead time (the last one holds), and `camera: [{ at, zoom, x, y }]` pushes in on a recording point at part frame `at` (use `style.atRec` for marks in the first clip and `shotFrame(clips, style.FPS, t)` for a recording second in any clip). Its `redact`, `marks` (`Marker`) and click cursor ride the camera. End on evidence with `EndDim` and `Lift`, which floats one or several regions of a frozen recording frame on a labelled card. Do not copy this frame logic into the film. For a first cut, use `camera="auto"`, which zooms on the recorded clicks, or start from `autoCamera(recorded, { fps: style.FPS, clips, page })` and edit the moves.
- For a cover in the finished composition, pass `redact={[{ x, y, w, h, color: '#fafafa' }]}` to `Shot` or `Panel`. Coordinates are in recording CSS pixels. Optional `from` and `to` limit the region to recording seconds. Omit `color` to use theme ink, or use `mode: 'blur'` for a blurred region. The underlying MP4 keeps its original pixels.
- Set `len: style.shotLen(from, to, 0)` and `<Shot holdSeconds={0} … />` to play the clip through its out point. For an evidence ending, add `endHoldFrames: style.hold(2)` to the part. Its last picture stays frozen without an exit. For a comparison, use `<SideBySide left={before} right={after} separator="=" values={[a, b]} />`. The two slots accept full-stage content, and both the separator and highlighted values are optional.
- Use `caption: true` to follow narration or a caption string for a single line. For changes within a clip, define `const at = style.atRec(from, recorded)` and use `caption: [{ at: 0, line: copy.ready }, { at: at('result'), line: copy.result }]`. Cues use part-relative frames. `at(4.2)` accepts a recording second. Set `captionAccent: false` on a part or `accent={false}` on standalone `Captions` for uniform word color.

## Voice, cuts, and delivery

1. Write `beats/<id>/vo.txt`, with alternates in `vo.<variant>.txt`. Split the line into `say` phrases that cover its words in order. Phrases match the voice-over by their words, ignoring case, punctuation and how numbers are written ("99", "ninety-nine"). A phrase that does not continue the line, or that the voice-over does not say, fails the render with an error naming the beat and the phrase; fix the phrase or re-voice the beat. For several phrases in one part, use `say: [{ at, say }, …]`, with part-relative frames.
2. Run `pnpm voice <id> --draft` for offline narration. Draft mode reuses a complete paid or legacy take for the same line. For changed or missing takes it uses macOS `say`, FFmpeg, and `ffprobe`, estimates word timings within each sentence, and publishes the result as the active take. For paid narration, configure the ElevenLabs voice in `brand.json` and set `ELEVENLABS_API_KEY`. Run `pnpm voice --preflight` to check voice and plan access without spending credits, then `pnpm voice <id>` or `pnpm voice <id>:<variant>` to generate. One call returns the audio and its word timings (ElevenLabs with-timestamps, keyed to the line as written); there is no separate transcription. `vo.json` keeps the ElevenLabs `history` item: restore a lost MP3 with `pnpm voice --restore <id>[:<variant>]` for 0 credits instead of generating it again. A changed line can play unvoiced with captions until re-voiced.
   For a WebVTT file of a beat's narration, run `pnpm exec video-vibe captions <id>[:<variant>]`. It writes `public/<id>/captions[.<variant>].vtt`, timed to that beat's `vo.mp3`.
3. Place optional project-owned music cues in the film's public directory. Define versions in `src/versions.ts`, for example `{ tour: ['intro', 'ask:standalone'] }`.
4. Run `pnpm exec video-vibe contact --composition tour` to inspect the exact part-start frames after timing and overlaps. Add `--entry src/index.ts` for a custom entry point or `--out <parent>` for another output directory. For tooling, read `props.segments` from the resolved composition metadata. Each entry contains the beat, optional variant, absolute `startFrame`, and absolute part starts in `parts`.
5. Preview with `pnpm studio` and render with `pnpm render tour out/tour.mp4` or `pnpm render beat-demo out/demo.mp4`. Before publishing, run `pnpm exec video-vibe master out/tour.mp4 out/tour.mastered.mp4` to normalise loudness to -16 LUFS / -1.5 dBTP (two-pass FFmpeg `loudnorm`), and heed its warning if the mix needs evening out. Verify that each beat renders without cue errors or missing footage warnings, appears in at least one version, and matches its reviewed storyboard row.
