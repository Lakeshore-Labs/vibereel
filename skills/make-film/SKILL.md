---
name: make-film
description: Use when making or changing a product film with vibereel — a new project, a new video or beat, a recording, narration, music, an audience version or a render. Covers the script → storyboard → record → compose → voice → render workflow and its conventions.
---

# Make a film with vibereel

A project holds recordings (`recordings/<name>.yaml`, webreel steps run by Playwright) and videos (`videos/<slug>/video.tsx`, Remotion compositions in TSX, with `narration.yaml` beside them). `vibereel.config.yaml` holds the theme, voice and defaults. Generated files go to `.vibereel/` and renders to `out/`; neither is committed. The references beside this file describe every file and command: [getting started](references/getting-started.md), [recording](references/recording.md), [narration](references/narration.md), [composing](references/composing.md), [framing](references/framing.md), [CLI](references/cli.md) and [library](references/library.md). Each step below names the one to read before it: read it then, not from memory.

## Order of work

Follow these in order. Do not skip ahead to writing a video.

1. **Learn the product.** Read its README and docs, then open its UI package: its `package.json` (what the UI is built on) and the components a film would show. Look for a way to feed those components fake data before choosing a recording: the UI library's own runtime or mock hooks (assistant-ui's `useExternalStoreRuntime` or `useLocalRuntime` with a scripted adapter, a react-query client with seeded data), or mocks and fixtures already in the repo's tests. If one exists, film the real components with `Live`; record only when none does. The choices are at the top of Record.
2. **Write the brief** (see Brief) and show it to the user. **Stop and wait** for them to confirm or correct it. If no one can answer, end your turn with the brief: do not build a film on a brief nobody confirmed.
3. Script and storyboard, then record or set up `Live`, compose, voice with `--draft`, and review against [framing](references/framing.md) until every beat shows the real product, framed and readable.
4. Full render, then ask before anything that spends or publishes.

The example video from `init` is a smoke test that the tools work. Do not build the film by editing it: replace it.

## Find or make the project

This skill works from any folder. The project is the directory with `vibereel.config.yaml`: the current directory, or one below it (`find . -name vibereel.config.yaml -not -path '*/node_modules/*'`). If there is none, read [getting started](references/getting-started.md), then make one where the user wants it (for a product, a `video/` folder in its repository; ask when unsure):

1. `pnpm dlx https://github.com/Lakeshore-Labs/vibereel/releases/download/v0.1.1/lakeshore-labs-vibereel-0.1.1.tgz init <dir>`. In a vibereel checkout, `node scripts/cli.mjs init <dir>` does the same.
2. `cd <dir> && pnpm install`. It installs vibereel and the skills below.

The project's `AGENTS.md` (and `CLAUDE.md`, which includes it) points agents that start there back to this skill.

Its example video (`videos/example/`) renders with no app, recording or API key: `pnpm vibereel voice --draft`, then `pnpm vibereel review example`. Recording an app also needs `pnpm exec playwright install ffmpeg`. When a command stops on a missing prerequisite (Chrome, FFmpeg, a key), it prints the one-line fix: run it, or tell the user. Run every command below from the project directory. Every vibereel command is `pnpm vibereel <command>`; `pnpm vibereel` alone lists them.

## Skills and MCP servers

`pnpm install` puts the upstream skills in the project, at `.claude/skills/<name>/SKILL.md` (and `.agents/skills/` for Codex). An agent loads skills only when its session starts, and only from the directory it starts in, so this session may not have them (it started elsewhere, or before `pnpm install`). When a step needs a skill that is not in your skill list, read `<project>/.claude/skills/<name>/SKILL.md` directly, and the files it points to. Load these as you reach them:

| Step | Skill | vibereel parts |
| --- | --- | --- |
| Record | (this one) | recording files, `login`, `record` |
| Compose, animate | `remotion-best-practices` (it routes to `remotion-markup`, `remotion-interactivity`, …) | `beat`, `createComposition`, `Bleed`, `Lift`, `Marker`, `EndDim`, `Title`, `Headline`, `Captions`, `Live` |
| Components | `snapcn` | `npx shadcn@latest add @snapcn/<name>` into `components/` |
| Voice, music, sound | `text-to-speech`, `music`, `sound-effects` (`setup-api-key` for a bad key) | `voice`, `captions`, `theme.sound` |
| Render | `remotion-render` | `render`, `master` |

The vibereel plugin (Claude Code or Codex) adds two MCP servers, pinned. If this skill came from the skills CLI instead, the project's README.md ("Start agents here") gives their config; they load in the next session. Until then, find components in <https://snapcn.dev/llms.txt> and selectors with `pnpm exec playwright codegen <url>`.

- **shadcn MCP**: to find and install components. Search it before writing a component by hand; it searches the registries in `components.json`, `@snapcn` (Remotion video components) included, and shows a component's files and its `npx shadcn@latest add @snapcn/<name>` command.
- **Playwright MCP**: to look at the app before writing a recording. Open the page, take a snapshot, and read the roles and accessible names it shows; those are the selectors to use (`role=button[name="Run"]`). Check the page a step leads to, and what to redact. Never use it to make footage: `vibereel record` does that.

## Brief

Before writing anything, learn the product from what is already there: its README, docs, UI and code. Then draft the brief: audience, one-line pitch, length, what the film must show, and the look.

1. Show the user the drafted brief and ask them to confirm or correct it, in one message. Ask only what the repository cannot tell you: which environment or account to record, its sign-in, and whether to spend on voice or music. Never ask what the product's own docs answer.
2. Always ask before spending ElevenLabs credits (`voice` without `--draft`, music), recording a signed-in app, or pushing or publishing anything.

## Script and storyboard

1. In `script.md`, write the audience, the one-line pitch, and the story in beats. Give each beat a `Screen:` description and a `VO:` line.
2. In `storyboard.md`, make one row per beat: Beat, Recording, Shot, Motion, Parts (`Bleed`, `Lift`, `Marker`, `EndDim`, `Title`, or a snapcn component). Get the user's review of the script and storyboard before recording.

## Record

Read [recording](references/recording.md) before writing a recording. Choose how to show the product, in this order:

- `Live` (see Compose) when the product's UI is React components you can import and its data layer is easy to fake: no recording at all.
- Record against the product's own replay or fake backend (a demo mode, fixtures, a mock server) when it has one.
- Record the live app last: it needs a sign-in, real data to redact, and takes that can fail.

1. Look at the page with the Playwright MCP first, to find its selectors. Then write `recordings/<name>.yaml` (start from `recordings/app.yaml`) in webreel's step vocabulary, with `url` and `waitFor`. Give a `label` to every step a video will point at.
   - Steps: `click`, `type`, `key`, `scroll`, `hover`, `moveTo`, `drag`, `select`, `wait`, `navigate`, `pause`. Targets: `text`, `selector`, `within`.
   - A selector is a Playwright selector. Prefer roles and accessible names, such as `role=button[name="Run"]`.
   - Hold each state long enough to read it: a labelled `pause` of 1.5–3 s.
   - Put steps several recordings share in `recordings/include/*.yaml` (`{ steps: [...] }`) and list them under `include`.
   - The yaml-language-server comment at the top gives autocomplete and checks the file.
2. For a page that only updates on reload, use `{ action: wait, text: Succeeded, reload: 10000, timeout: 600000 }`. To fail a take that missed the data the storyboard needs, add `expect: [{ label, text | selector, count? }]`. The results land in `events.json`.
3. Privacy comes first. List every element that shows a name, email, account id or hostname under `redact: [{ selector }]`. Every match is masked in every frame, so the footage never holds it. Check the footage anyway.
4. For a logged-in app, run `pnpm vibereel login <app> [url]` (the url defaults to `$APP_ORIGIN`), sign in, and close the browser. It saves `.auth/<app>.json`. Then add `auth: <app>` to the recording. Each take starts in a fresh session: add steps that dismiss first-visit tips and banners and set remembered UI state (zoom, panels) before the first labelled step, and run `login` again when a take lands on a login page. Relative urls resolve against the recording's `baseUrl`, then `HOST_ORIGIN`, then the config's `defaults.baseUrl` (`$APP_ORIGIN`: set `APP_ORIGIN` in `.env`, never in a committed file).
5. Run `pnpm vibereel record recordings/<name>.yaml`. It writes `.vibereel/captures/<name>/raw.mp4` and `events.json`, with each step's start, end and target rect.
   - `HEADED=1` shows the browser.
   - A failed take leaves `failed.json` with the command to run again, and the video refuses to render until the take is redone.
6. Review the take: open it in Studio, or extract stills at the labelled times with FFmpeg. Check each state is readable and nothing private shows. Re-record a take that shows a spinner, an error, a login page or the wrong result.

A recording is reusable: several videos can use it, and each beat names the recordings it uses.

## Compose

Read [composing](references/composing.md) and [framing](references/framing.md) before composing; [library](references/library.md) lists the entry points to import from. Frame every product beat as framing shows: the region that changes large and readable, pushed in on or lifted, titles only to open and close.

In `videos/<slug>/video.tsx`, build beats with `beat(id, title, narration[id], parts, recordings)` and register them with `createComposition({ video: '<slug>', beats, versions, style, output })`. The example from `init` shows the whole file: a `Title` beat and a `Live` beat. Import the video's `Compositions` in `remotion.ts`.

- A part is `{ len, el, say?, keep?, enter?, exit?, caption? }`. `len` is in frames: use `style.sec(s)`.
- Full-frame footage is `Bleed`, with `src` the recording name and `rec` its events (`recs[name]`):
  - `clips: [[from, to], …]` skips dead time; the last clip holds.
  - `page` crops, and `fill` continues a short page.
  - `camera: [{ at, zoom, x, y, duration }]` pushes in on a recording point at a part frame. Use `style.atRec(from, rec)` for a label's time, and `shotFrame(clips, style.FPS, t)` inside clips.
  - Establish the whole screen before an eased push. For a first cut, use `camera="auto"`.
  - `redact` covers or blurs rects in recording px, for anything still visible; `marks` highlights them.
- End on evidence: `EndDim` darkens the end frame, and `Lift` floats regions of a recording frame on labelled cards.
- To tune a shot by eye, register (from `@lakeshore-labs/vibereel/studio`) `<BleedStudio id="tune-…" style={style} defaultProps={{ src, clips, page, camera }} />` (or `LiftStudio`) beside the compositions. Edit it in Studio's props panel, then copy the values into the beat.
- For a product whose UI is React components, `Live` (from `@lakeshore-labs/vibereel/parts`; `src/parts/Live.tsx` in vibereel documents it) films them instead of a recording: import them from the product's source, replace its data layer with an in-memory fake (a webpack `NormalModuleReplacementPlugin` in `remotion.config.ts`), and drive them with acts at frames (`click`, `dblclick`, `typeText`, `point`, `run`). Freeze their CSS animations and transitions in the project's CSS.
- Titles: `Title` and `Headline`; `*word*` accents a word. They shrink to fit by themselves.
- Any other component is plain Remotion: find it with the shadcn MCP (or <https://snapcn.dev/llms.txt>), and `npx shadcn@latest add @snapcn/<name>` installs it into `components/`. Use only names the registry lists.
- Keep the look in the config's `theme`: `mode`, `font`, `palette`, `pace`, `sound`, `cue`. Keep logos, fonts and music in `assets/`, imported from the video.
- A version is an audience's list of beats (`{ tour: ['intro', 'ask:short'] }`, where `ask:short` plays beat `ask` with the variant line `short`, given as `beat(…, recordings, { short: narration['ask.short'] })`). Every beat also renders alone as `<slug>-beat-<id>`.

## Voice

Read [narration](references/narration.md) before voicing.

1. Write each beat's line in `videos/<slug>/narration.yaml`, keyed by beat id; a variant line is `<id>.<variant>`. In the beat, split the line into `say` phrases that cover its words in order: `say: 'whole line'`, or `say: [{ at, say }, …]` with part-relative frames. A part lasts at least as long as its phrases.
2. Run `pnpm vibereel voice --draft` for free macOS `say` takes while timing the cut.
3. For the paid voice:
   - Set `voice` in the config and `ELEVENLABS_API_KEY` in `.env`.
   - Run `pnpm vibereel voice --preflight` (0 credits), then `pnpm vibereel voice [slug]`.
   - Each line is voiced once into `.vibereel/tts/<hash8>.mp3/.json`, and `tts/<slug>/takes.json` names the take the video plays. An unchanged line is reused, also by every other video that says it, so re-running or adding an audience cut costs nothing for the lines it shares.
   - If the voice mispronounces a word, add `voice.pronunciations: [{ string_to_replace, alias }]` and run it again; only the lines with that word are re-voiced.
   - To recover a lost MP3 for 0 credits, run `pnpm vibereel voice --restore <slug>/<key>`.
4. A phrase the take does not say fails the render, naming the beat and the phrase. Fix the phrase, or re-voice the line.
5. For WebVTT files, run `pnpm vibereel captions [slug]`. Each file is written beside its take, with times in seconds of that take.

## Review

Do not wait for a full render to see a change. [CLI](references/cli.md) describes `review`, `render` and `master`. After each change:

1. Run `pnpm vibereel review <version> --changed`. It renders the half-size preview again if anything changed, picks the frames where the picture changes, and prints the paths of `out/review/<version>/sheet-N.jpg` with a summary (`N frames, M changed since the last review`). The first run shows every frame.
2. Read the sheets one at a time. Each still is labelled with its frame, time, status and the line being said. Check each beat against its storyboard row: footage present, text fitting, and only the frames you meant to change marked changed. Compare each sheet against the stills in [framing](references/framing.md): a small subject, an unframed full-screen UI or a mostly empty frame needs a push, a `Lift` or a cut. Read the visible text in every frame for names, emails, paths and hostnames, and redact or re-record what should not show. `index.json` lists every frame.
3. For a detail, run `pnpm vibereel review <version> --frame <n> ...`: exact frames, full size, in `out/review/<version>/frames/`.
4. For motion, timing and sound, watch `out/<version>.preview.mp4`. `pnpm studio` is for tuning a shot by hand.

## Render and deliver

1. Render in full only at the end: `pnpm vibereel render <version>` (to `out/<version>.mp4`; with no version named, every version in `remotion.ts`).
2. Master for -16 LUFS and -1.5 dBTP: render with `--master` (writes `out/<version>.mastered.mp4`), or run `pnpm vibereel master <in.mp4> <out.mp4>`. Heed its warning if the mix needs evening out (`theme.sound.music`, `ducked`).
