# vibereel design

Status: proposal for review. Replaces the YAML-video direction of PR #9. Section 13 is the current scope; the rest records direction.

## 1. What it is

A TypeScript library and CLI for narrated product videos of real web apps: script the browser, record it, voice the narration, compose with Remotion, render. First user: ten narrated product videos.

## 2. Requirements

| # | Requirement | Source |
|---|---|---|
| R1 | Use the full capabilities of Remotion, snapcn/shadcn and other libraries; never wrap them in a lesser layer | owner |
| R2 | Strongly typed end to end, including references between data and code | owner |
| R3 | Borrow existing formats/packages; invent only what nothing provides | owner |
| R4 | Reusable core (browser-safe) so a web app is possible later, without designing for it now | owner |
| R5 | Recordings reusable across videos | The first user's videos (two reuse others' footage) |
| R6 | Narration drives timing: visuals change on spoken cues | all 10 videos |
| R7 | Privacy: names, emails, hostnames, ids never visible in output | owner |
| R8 | Paid voice never re-paid for unchanged lines; recordings never redone by a re-render | cost |
| R9 | Authored files in git, generated media out of git | team use |
| R10 | Work lands as small reviewable PRs | owner |

## 3. Principles

1. **Who runs it decides the form.** Things executed by something other than React are data: recordings (run by Playwright), narration text (run by the TTS), project config. Things React renders are TSX: the video itself.
2. **Fix at the source.** If the output needs a patch, fix the step that produced it (e.g. redact while recording, not with covers afterwards).
3. **A mechanism only where two implementations exist today.** Otherwise a plain function.
4. **Every format is a zod schema**; types come from z.infer; the node side parses every file it reads or writes. The browser reads the tools' own output as its types and checks hand-written files with zod/mini, so a Player carries no full zod.

## 4. Architecture

```
recordings/*.yaml ──record (Playwright)──▶ capture: raw.mp4 + events.json ─┐
narration.yaml ──voice (provider)──▶ take: mp3 + words ──────────────────────┼─▶ video.tsx (Remotion composition) ──render──▶ mp4 ──master──▶ final mp4
vibereel.config.yaml (theme, voice, defaults) ─────────────────────────────┘
```

Entry points (one package, subpath exports):
- `@lakeshore-labs/vibereel`: browser-safe core. Parts (Bleed, Lift, Marker, EndDim, Title, captions, cursor), the `Video`/`Beat` composition helpers, cue timing, autoCamera, the config and narration schemas (zod/mini). No fs/process/Playwright/TTS SDK; enforced by an esbuild browser-bundle test.
- `@lakeshore-labs/vibereel/node`: recorder, voice providers and cache, captions writer, master, sign-in, render, file loader, the schemas of the files the tools write and of recordings
- `@lakeshore-labs/vibereel/studio`: BleedStudio and LiftStudio, Studio-only shots with zod schemas for the props panel
- `vibereel` CLI, the one entry point of a project: `init`, `login`, `record`, `voice`, `captions`, `render`, `review`, `master`. Each command calls the upstream tool directly (Playwright, Remotion's CLI and renderer, ElevenLabs, FFmpeg) and adds a project convention (paths, defaults, which compositions are videos); a command that would only forward to an upstream CLI is left out (Studio is `remotion studio`, whose entry and public dir come from `remotion.config.ts`).

## 5. Data formats (zod, JSON Schema emitted for editor autocomplete)

**Project config** `vibereel.config.yaml`: theme (snapcn theme tokens + fonts), voice (provider, voice id, model, settings, pronunciations), defaults (fps, size, baseUrl). `$VAR` from env.

**Recording** `recordings/<name>.yaml`: webreel's step vocabulary (vercel-labs/webreel, Apache-2.0): `url`, `steps` (click, type, key, scroll, hover, drag, select, wait, moveTo, navigate, pause; targets by text/selector/within; `label`; `include`), plus `redact` (selectors) and `expect` (assertions). webreel's `screenshot` is left out: a still taken by the page would bypass the take's redaction (stills come from the footage, with `remotion still`). Our extensions go through `defineStep({ action, schema, run })`, the same API as the built-ins (two implementations exist: webreel actions and ours, e.g. wait-with-reload).

**Capture sidecar** `events.json`: viewport, duration, per labelled step start/end time and target rect, clicks. Written by our recorder (Playwright's trace format is internal, not a public format).

**Voice take sidecar** `tts/<hash8>.json`: the line, its words (start, end), seconds, provider, voice, model, ElevenLabs history id, when it was made. **Takes index** `tts/<video>/takes.json`: each narration key's take for the current config. (With segments, later: segments (id, start, end) join the sidecar.)

## 6. The video: TSX

A video is a Remotion composition built from library parts and any component (snapcn via `npx shadcn add @snapcn/<name>`, or the project's own). Illustrative API (lane 1 finalises names):

```tsx
// videos/raw-to-gold/video.tsx
import { Video, Beat, Bleed, Title, EndCard } from '@lakeshore-labs/vibereel'
import { TextHighlight } from '../../components/snapcn/text-highlight'

export default (
  <Video id="raw-to-gold">
    <Beat narration={['Every gold table traces back', { cue: 'raw', text: 'to the raw files it came from.' }]}>
      <Bleed recording="lineage" camera={[{ at: 'raw', target: 'graph', zoom: 1.6 }]}>
        <TextHighlight from="raw" target="raw-node" />
      </Bleed>
    </Beat>
    <EndCard />
  </Video>
)
```

- `Video` creates the composition; `calculateMetadata` reads the voice and capture sidecars, so beat length = narration length (default; overridable per beat).
- `Beat` lays out with Remotion `<Series>`; inside it, `useCue('raw')` gives the frame a cue starts. Anything Remotion can do works inside a beat, because it is Remotion.

## 7. Recording

- Playwright runs the webreel steps; capture with `page.screencast` (Playwright 1.65, already on PR #8).
- **Record at the output size** (device scale factor 1, 1920x1080 viewport or the configured size). Removes the `sized()` hi-DPI helper.
- **Redact while recording** (R7, fix at source): `redact` selectors hidden via an injected style rule before frames are captured (or Playwright's `mask` where screenshots are used). Render-time covers remain only for imported footage. Removes `LiveCovers` for recorded footage.
- Sign-in: Playwright `storageState`, saved by `vibereel login <name> [url]` (Playwright's `codegen --save-storage` in Chrome, to `.auth/<name>.json`, at `$APP_ORIGIN` by default) or a shared `include` step.
- Later, if needed: `import` brings external footage in as a capture (with `redact` boxes applied at render, since it was not recorded by us).

## 8. Voice

- Provider interface: the Vercel AI SDK (`ai`) `generateSpeech` with `@ai-sdk/elevenlabs`, not one of ours. Its ElevenLabs provider already passes with-timestamps alignment (returned in providerMetadata), request stitching (previous/next text and request ids), pronunciation dictionary locators, voice settings and text normalisation. Other speech providers swap in; `transcribe` covers local/remote word timings; the same provider also does music and sound effects. Free drafts: macOS `say` as a small custom AI SDK speech provider (the SDK's provider spec), so drafts and paid takes go through one call. Check: whether the ElevenLabs history id is reachable from the response headers the SDK returns.
- **Cues by segment, not by string matching** (R6): narration is a list of segments; each segment is synthesized separately with ElevenLabs request stitching (`previousText`/`nextText`/`previousRequestIds` in the official SDK) so prosody stays continuous, and a cue's time is its segment's start in the joined audio. Removes the phrase matcher and its number normalisation (the r1 silent-audio bug class). Drafts get exact cue times the same way (segment durations), no estimated word timings.
- Word timings (captions only): ElevenLabs `convertWithTimestamps` alignment; drafts via `@remotion/install-whisper-cpp` or no captions in drafts.
- Cache (R8): one take per narration line today, key sha256 of {line after pronunciations, provider, voice, model, settings} (a draft: say's voice and rate); files `tts/<hash8>.mp3/.json` (manim-voiceover's scheme: content-addressed), shared by every video of the project, so a line several cuts say is voiced and paid once (AppBox: 7 audience cuts share most lines). Same key = reuse, so reverting the config re-uses the earlier take for free. `voice` writes `tts/<video>/takes.json`, the take for each key under the current config, before voicing anything (for the takes that exist) and after each new take; the video plays only the take it names, and only while that take says the beat's line, so a stale take never plays. `captions [video ...]` and `voice --restore <video>/<key>` act on those named takes. With segments (later) the key adds previous/next text. Pronunciations via ElevenLabs pronunciation dictionaries, cached in `tts/pronunciation.json`.

## 9. Rendering, captions, theme, review

- Render: `vibereel render [video ...] [--master | --preview]`: `remotion bundle` once, `@remotion/renderer`'s `getCompositions` to find the video versions when none is named, `remotion render` each to `out/<video>.mp4`; master: two-pass ffmpeg `loudnorm`, to `out/<video>.mastered.mp4`. `--preview` is `--scale=0.5 --x264-preset=ultrafast` to `out/<video>.preview.mp4`, plus the timeline `calculateMetadata` worked out (each beat's start frame and line) in `out/<video>.preview.json`. It keeps Remotion's concurrency: on a film of Live components, more tabs were slower, so the project sets it (`Config.setConcurrency`).
- Review: `vibereel review <video>` is what an agent reads to check its own film, in place of each project's frame and contact-sheet scripts. The frames come from the film, not from a guess about it: FFmpeg's `mpdecimate` on the preview, which compares each frame with the last one it kept, so gradual change (a crossfade, a row sliding in, a slow camera move) adds up until it counts; the scene score compares neighbouring frames and misses it. Its `hi` is 64×96 by default (`--threshold 96`, `lo` 5/12 of it as FFmpeg's own), the last frame of a burst of changes under 0.4 s apart is kept (one every 3 s through a longer burst), plus the first and last. Each is compared by `ssim` with the last run's still of the same frame (kept in `previous/`), so after a change `--changed` shows only what moved. Stills go twelve to a labelled sheet because an agent reads one image at a time. Chrome (Playwright) lays out the sheets because FFmpeg builds without `drawtext` (Homebrew's, Remotion's) cannot write labels. `--frame` renders exact frames full size with `renderStill` for one moment. The loop is `review --changed` after each change, `--frame` for a detail, and a full `render` only to deliver.
- Captions: `@remotion/captions` from the take's words; WebVTT export.
- Theme: the config's tokens go straight to snapcn's theme (`SnapCnTheme`) plus fonts; our own style system shrinks to what snapcn's theme lacks.
- Studio for tuning a shot by hand; `review` for checking a change.

## 10. Project layout (researched; each piece follows a named convention)

`vibereel init [dir]` writes the authored files; the tools write `.vibereel/` and `out/`.

```
<project>/
  vibereel.config.yaml            # theme, voice, defaults (fps, size, baseUrl: $APP_ORIGIN); $VAR from the environment
                                  # or .env                                         (webreel.config.json, manim.cfg)
  remotion.ts                     # Remotion entry registering each video's Compositions (Remotion's own entry)
  remotion.config.ts              # entry, public dir .vibereel/, YAML imported as data, the @/ alias (Remotion config)
  modules.d.ts                    # types for *.yaml and asset (png, svg, mp3) imports
  package.json, tsconfig.json, pnpm-workspace.yaml
  components.json  components/    # shadcn/snapcn and project components (shadcn convention)
  assets/                         # logo, fonts, music, imported by the videos       (Hugo assets/)
  recordings/<name>.yaml          # webreel steps; include/ for shared steps (webreel include, demo-maker fragments)
  videos/<video>/video.tsx        # the video: createComposition({ video: '<video>', … }); one-off assets beside it
                                  #                                                   (Hugo leaf bundle)
  videos/<video>/narration.yaml   # each beat's line by narration key (<beat> or <beat>.<variant>); voiced by
                                  # `voice`, imported by video.tsx
  .auth/<name>.json               # Playwright storageState sign-ins, gitignored; outside .vibereel/, so never
                                  # bundled or served                                   (Playwright .auth)
  .vibereel/                      # generated, gitignored; Remotion's public dir      (webreel .webreel/)
    captures/<recording>/raw.mp4, events.json   (failed.json while a take is incomplete or failed)
    tts/<hash8>.mp3, .json, .vtt  # voice takes, shared by every video              (manim-voiceover)
    tts/<video>/takes.json        # each key's take for the current config: the one the video plays
    tts/pronunciation.json        # the ElevenLabs pronunciation dictionary's id, version and rules
  out/                            # renders, gitignored                               (Remotion out/)
  .gitignore, .env.example        # .env gitignored; .env.example lists ELEVENLABS_API_KEY and APP_ORIGIN
  .mcp.json                       # the shadcn MCP (components, @snapcn) and the Playwright MCP (selectors), pinned
```
The video reads only what it renders from the config (the theme and frame defaults), so the voice config and the app's origin (`$APP_ORIGIN`, in `.env`) never reach a bundle. The recorder stages its frames in the OS temp dir, never in the project. No lockfile: generated files are plain files at predictable paths, so DVC can be added later (dvc.yaml stages over these commands, dvc.lock, remote storage) without our code.

## 11. Borrowed vs ours

| Need | Borrowed |
|---|---|
| Composition, timing, rendering, Studio, player | Remotion (+ captions, mac-cursors, sfx, layout-utils, zod-types) |
| Components | snapcn/shadcn registry |
| Browser automation, capture, masking, auth | Playwright |
| Step format | webreel |
| TTS provider interface, alignment, stitching, pronunciations | Vercel AI SDK `generateSpeech` + `@ai-sdk/elevenlabs` (PR #8 uses the ElevenLabs SDK directly; switch when voice is next touched) |
| Rendering locally or in the cloud | Remotion renderer / Lambda / Cloud Run |
| Local word timings | @remotion/install-whisper-cpp |
| Loudness | ffmpeg loudnorm |
| Captions file | WebVTT via @remotion/captions |
| Auto zoom | OpenScreen planner (MIT, ported) |
| Provenance (later) | C2PA via @contentauth/c2pa-node |
| Artifact tracking (later, if needed) | DVC |

Ours, because nothing provides it: the step runner (webreel format on Playwright, with rects and step times), narration-driven beat timing and cues, the footage parts (Bleed, Lift, Marker, EndDim on snapcn screen-recording), the voice cache.

## 12. Removed

json-render; the YAML video spec, `compile` and the shot/overlay registry; the phrase matcher and number normalisation; `sized()`; render-time covers for recorded footage; estimated draft word timings; the old custom login script; each project's own still and contact-sheet scripts (now `vibereel review`); brand.json/pronunciation.json as separate files; the old `beats/<id>/record.mjs` project mode.

## 13. Scope now: minimal extendable core

Now (two units of work):
0. **PR #8** (ecosystem adoption): code review, then merge.
1. **core** (reworks PR #9): remove json-render, the YAML video spec, `compile` and the shot/overlay registry. Keep: the recording schema (webreel steps) and the Playwright step runner, the sidecar schemas, the browser-safe core boundary. Videos stay TSX with the existing parts. The project layout (section 10) and `vibereel init` are in scope now: the layout is a contract every project builds on, so it is not deferred. Proof: r10 as TSX renders the same frames as the approved render (SSIM ≥ 0.99, identical audio).

It is extendable because a video is plain Remotion (any component or library), recordings use a standard step format, and every file has a schema.

Later, only when a concrete need appears (sections 7, 8, 10 describe the intended direction, not current scope):
- voice segments with request stitching (current per-line voice plus the fail-loud cue matcher works);
- recording at output size and redaction while recording (at the next re-record);
- `defineStep`, moving voice onto the AI SDK, theme via snapcn tokens;
- migrating the 10 videos (they render today; convert each recording when it is next re-recorded);
- provenance (C2PA), DVC.

## 14. Risks and open questions

- ElevenLabs stitching quality across segments: needs one paid listening test before lane 2 lands.
- Redaction during `page.screencast`: PR #8 falls back to masked screenshots because screencast cannot mask; an injected style rule may work with screencast. Lane 3 verifies.
- Existing approved takes and footage must keep rendering identically through the migration (lane 1 and lane 5 parity checks).
- Remotion company licence is required above 3 employees.
