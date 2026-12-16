# The command line

[README](../../../README.md) · [Getting started](getting-started.md) · [Recording](../../film-footage/references/recording.md) · [Narration](../../film-finish/references/narration.md) · [Composing](../../film-build/references/composing.md) · [CLI](cli.md) · [Library](../../film-build/references/library.md)

`vibereel <command>` runs in a project (`pnpm vibereel <command>`, or `pnpm exec vibereel`), and reads `.env` first. Each command runs the upstream tool itself (Playwright, Remotion's CLI and renderer, ElevenLabs, FFmpeg) and adds the project's conventions:

| Command | Runs | The convention it adds |
| --- | --- | --- |
| `init [dir]` | (copies `templates/project`) | the [project layout](getting-started.md#start-a-project), with an example that renders with nothing set up; never overwrites a file |
| `init --agents [dir]` | (writes `.codex/agents/`) | the film pipeline's Codex roles, one `<role>.toml` each, with every vibereel skill but the role's own turned off; rewrites them, for a project made before them or after an upgrade |
| `init --pro [dir]` | (edits `components.json`) | installs snapcn Pro components like free ones, with `SNAPCN_API_KEY` from `.env`; keep such a project in a private repository, since Pro's source is licensed |
| `status [video ...]` | (reads `videos/<slug>/*.md`) | each film's [handoff files](handoff.md): every stage, its status, what happens next or waits for you, the open defects by owner, and the latest decision on each subject from `decisions.md` |
| `board [video] [--port <n>]` | a local server and a React page | the film's review board at `http://localhost:4321`: the brief, each beat's voice-over, on-screen line, storyboard, take and cut, where the film stands and the newest render, kept current as the files change, with Open in Studio for the film and each beat (it starts Remotion Studio, or uses the project's own if it runs, and stops the one it started); every line is edited in place and every still takes a note, and one Send appends them to `videos/<slug>/feedback.md` ([handoff files](handoff.md#feedbackmd)); it never edits a role's file |
| `board [video] --snapshot <out.html>` | the same page | one self-contained HTML file, with the data and stills inlined, to send or open anywhere; sending is off |
| `login <name> [url]` | `playwright codegen --save-storage` in Google Chrome | saves to `.auth/<name>.json`, which a recording's `auth: <name>` reads; the url defaults to, and a relative url resolves against, `HOST_ORIGIN` or the config's `defaults.baseUrl` (`$APP_ORIGIN`) |
| `record <recordings/name.yaml> ...` | Playwright | webreel steps, `speed`, redaction and expects (one that fails fails the take), in a visible Chrome that stays open (`HEADLESS=1` hides it); `.vibereel/captures/<name>/raw.mp4` and `events.json` |
| `voice [video ...]` | ElevenLabs, or macOS `say` with `--draft` | each `narration.yaml` line voiced once into the shared `.vibereel/tts/`, a cost report before spending, `tts/<video>/takes.json` |
| `captions [video ...]` | `@remotion/captions` | a `.vtt` beside each current take |
| `render [video ...] [--master \| --preview]` | `remotion bundle`, then `remotion render` per video | every video version in `remotion.ts` when none is named (not the beats alone or Studio tuning shots), one bundle for all, `out/<video>.mp4`; `--master` masters each to `out/<video>.mastered.mp4`; `--preview` renders half size with x264's `ultrafast` preset to `out/<video>.preview.mp4`, with its timeline (each beat's start and line) in `out/<video>.preview.json` |
| `review <video> [--changed] [--threshold <1-255>]` | FFmpeg `mpdecimate`, `ssim`; Chrome lays out the sheets | the preview (rendered first when missing or older than the project's files), its frames where the picture has changed since the last one picked, plus the first and last, to `out/review/<video>/<frame>.png`, `index.json` (frame, time, beat, line, `new`/`changed`/`same` against the last review, kept in `previous/`) and `sheet-N.jpg`, twelve labelled stills a sheet; `--changed`: only changed frames on the sheets |
| `review <video> --beat <id> [--changed] [--threshold <1-255>]` | `remotion render --frames` at the preview's size, then as `review` | one beat's frames only (its start to the next beat's), to `out/<video>.beat-<id>.preview.mp4`, reviewed into `out/review/<video>/beat-<id>/`, the frames numbered as in the film |
| `review <video> --frame <n> ... [--rects "<selector>,..."]` | `remotion bundle`, `@remotion/renderer` `renderStill` | exact frames, full size, from the composition, to `out/review/<video>/frames/<n>.png`; with `--rects`, each `Live` beat on the frame prints each selector's first match in its stage px (as its camera measures a target) and how many match, or `not in the page` |
| `master <in.mp4> <out.mp4>` | FFmpeg `loudnorm`, two passes | -16 LUFS integrated, -1.5 dBTP, the picture copied |

Studio has no command: `remotion.config.ts` already gives `remotion studio` the entry, the public dir and the YAML loader, so a project runs it as `pnpm studio`.

## Review, render and master

```sh
pnpm vibereel review <video> [--changed] [--threshold <1-255>]
pnpm vibereel review <video> --beat <id> [--changed]
pnpm vibereel review <video> --frame <n> ... [--rects "<selector>,..."]
pnpm vibereel render <video> --preview
pnpm vibereel render [video ...] [--master]
pnpm vibereel master out/<video>.mp4 out/<video>.mastered.mp4
```

`review` is how an agent checks its film. It reads the video's preview (`render --preview`, rendered first when it is missing or older than any file in the project outside `node_modules/` and `out/`). FFmpeg's `mpdecimate` picks the frames where the picture has changed since the last frame it picked, so gradual change (a crossfade, a row sliding in, a slow camera move) adds up until it counts. A frame counts when an 8×8 block differs by more than 96 a pixel on average (`--threshold`, 1–255: lower picks more frames), or a third of the blocks by 40 a pixel. It keeps the last frame of a burst of changes less than 0.4 s apart (one every 3 s through a longer burst), plus the first and last frame. It extracts them at the preview's size and compares each by SSIM with the last review's still of the same frame. It writes:

- `out/review/<video>/<frame>.png`
- `index.json`: each frame's time, beat, narration line, and `new`, `changed` or `same`
- `sheet-1.jpg`, `sheet-2.jpg`, …: twelve stills a sheet, each labelled with its frame, time, status and line. With `--changed` the sheets hold only the frames that changed.

The last run moves to `previous/`. `review <video> --beat <id>` does the same for one beat: it renders only that beat's frames at the preview's size (`remotion render --frames`, always, not the cached preview) and reviews them into `out/review/<video>/beat-<id>/`, numbered as in the film, so checking a beat never needs a whole preview or `remotion render` by hand. `review <video> --frame <n> ...` renders exact frames full size from the composition, to `out/review/<video>/frames/`, without a preview. With `--rects "<selector>,..."` it also prints, for each `Live` beat on the frame, where each selector's first match is in the stage (x, y, w, h in stage px, the camera's units) and how many match, or that it is not in the page: see the page at a frame without adding probes or debug outlines to the film. On the databox film (70 s, 2100 frames, its UI as `Live` components, 14 cores), `render --preview` took 5 min 21 s against about 16 min for the full render. `review` then took 4 s for 24 frames on two sheets. After a one-word title edit, it marked one frame, that title's, as changed.

A render's tabs are Remotion's concurrency: 3 in a new project, `Config.setConcurrency()` in `remotion.config.ts` (Remotion's own default, half the cores, can stall the computer). Set it to what `pnpm exec remotion benchmark` finds best: on the databox film, 3 of 14 cores rendered faster than 7 or 14.

`render` bundles the project once with Remotion's CLI (so `remotion.config.ts` applies) and renders each named video, or every video version `remotion.ts` registers, to `out/<video>.mp4`. With `--master` it then masters each. `master` normalises loudness to -16 LUFS integrated and -1.5 dBTP with a two-pass FFmpeg `loudnorm`, and copies the picture.
