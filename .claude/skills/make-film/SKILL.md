---
name: make-film
description: Use when making or changing a product film with Video Vibe — a new project, a new beat, re-recording a beat, narration, music, an audience version or a render. Covers the script → storyboard → record → compose → voice → versions → render workflow and its conventions.
---

# Make a film with Video Vibe

A film is a library of **beats** (one scene each) mixed into **versions** (an ordered list of beat ids per
audience). Every beat also renders alone as `beat-<id>`. Create a film in its product repository with `video-vibe new ./film [--name "Product"]` (sets the package and brand names). The paths below are relative to that film directory.

## Workflow

Do the steps in order. Don't record before the storyboard row exists.

1. **Script** (`script.md`): audience, the one-line pitch, the story in acts. Per beat: `Screen:` what
   is shown, `VO:` the narration line.
2. **Storyboard** (`storyboard.md`): one table row per beat with Beat, Shot, Motion and Parts. The Parts
   column names what the beat is built from (`Shot`, `Panel`, `Headline`, a snap-cn scene). Get the user's
   review of script and storyboard before recording.
3. **Record** (`beats/<id>/record.mjs`): a default export receiving `{ page, origin, click, type, wait, settle, mark }`.
   - `mark('<moment>')` at every moment the composition will use. `click(locator, name)` and `type(locator, text)`
     log the cursor position for `CursorTrack`.
   - `await act.settle(target?, { quiet: 500 })` before a mark waits for network idle and no visible spinner or
     `[aria-busy=true]` (in `target`, default the page), so the mark never shows a loading state.
   - Anything that must not be in the footage (sign-in, navigation, dismissing dialogs) goes in `export async function
     setup(act)`: it runs before the screencast and the clock, and its events are dropped. A failed take deletes
     the beat's previous `footage.mp4` and `events.json`.
   - A terminal proof (kubectl, a restore) is a beat that exports `terminal = true` (no origin needed). Its
     `run(act)` calls `await act.sh('kubectl get pods', { wait: 1200, cwd?, name? })`: the command is typed into a
     local terminal page, run with `sh -c`, its output streamed in, and a `sh` event (`{ name, cmd }`) is logged
     when Enter is pressed; `mark()` works as usual and `sh` returns `{ code, output }`. It is a piped child, not a
     PTY: plain text only (no colours, progress bars or interactive programs); use `--no-color`/`-o wide`-style flags.
     Redact secrets in the footage with `Redact`, not by editing the command.
   - Use `origin`, never a hard-coded host. Read anything environment-specific (project name, record id) from
     `process.env` with a default.
   - Selectors by role and accessible name (`page.getByRole(...)`), never CSS classes.
   - Pace for a viewer: `wait()` long enough that each state is readable (about 0.8–3 s), not as fast as the test
     runs.
   - Logged-in apps: save one session per persona to `auth/<persona>.json` (gitignored) and pass it as
     `PLAYWRIGHT_STORAGE_STATE`. One run records one persona. A two-persona scene is two beats, or one beat with
     `sources: [a, b]`.
   - To watch takes without a new window each time, start one Chrome with `--remote-debugging-port=9333
     --user-data-dir=<dir>`, sign in there once, and record with `CDP_URL=http://127.0.0.1:9333`: every take reuses
     its first tab and sign-ins. `HEADED=1` instead shows a fresh window per take.
   - Run it with `HOST_ORIGIN=<url> PLAYWRIGHT_STORAGE_STATE=auth/<persona>.json pnpm record <id>`. Output is
     `public/<id>/footage.mp4` (4K, 60 fps) and `events.json`.
4. **Verify the recording** before composing. Grab a frame at each mark and look at it:
   `ffmpeg -ss <t> -i public/<id>/footage.mp4 -frames:v 1 /tmp/<id>-<mark>.png`, where `t` is the mark's time in
   `events.json` (already in seconds from the footage start). Re-record if a mark shows a spinner, an error, a login page or the wrong state.
5. **Compose** (`beats/<id>/Beat.tsx`): return `Part[]`.
   - All on-screen text lives in a `copy` object at the top, page URLs included. `*word*` paints the accent.
   - Names, numbers and domains come from `data/`. Colours, fonts, durations and pace come only from the project
     theme and `brand.json`; a beat holds none of its own.
   - Footage times (`{ from, to }`, `cam` `t`, callout `t`) are in the recording's seconds. Prefer deriving them
     from `events.json` marks over hard-coding, so a re-record doesn't need hand edits.
   - Real emails, key IDs and vendor logos in the footage are hidden with `redact` on `Panel` or `Shot` (or the
     `Redact` part inside your own footage layer): `redact={[{ x, y, w, h }, { x, y, w, h, from: 4, to: 6.5, mode: 'blur' }]}`.
     Rectangles are in the recording's CSS px, the same space as Panel's `view` (read them off a frame of the
     footage); `from`/`to` limit one to a stretch of the recording in seconds; `mode` is `cover` (default, opaque,
     the safe choice) or `blur`. Check every mark's frame again after adding regions.
   - Register the beat in `src/beats.tsx`: `beat(id, title, line, parts, sources?, variants?)`.
6. **Voice**: the line is `beats/<id>/vo.txt`, with alternates in `vo.<variant>.txt`. Split it into `copy.say` phrases
   that cover it word for word. Each part speaks one phrase (`say`). Generate with `pnpm voice <id>` (or
   `<id>:<variant>`), which needs `ELEVENLABS_API_KEY` and the voice in `brand.json`. A beat whose line changed plays
   captioned and unvoiced until re-voiced.
7. **Music** (optional): supply project-owned audio cues in the film’s public directory.
8. **Versions** (`src/versions.ts`): `{ name: ['intro', 'ask:standalone', ...] }`.
9. **Preview and render**: `pnpm studio`; `pnpm render <version|beat-<id>> out/<name>.mp4`; a still with
   `npx remotion still beat-<id> out.png --frame=<n>`.

## Style (house defaults; a project's brand may change them)

The UI is shown as itself, never inside a laptop. Regions of the footage are cut out and floated as cards (`Panel`).
Each page sits under a slim address bar (`Shot` with `url`). Each shot plays whole before the camera moves, with eased
pushes and a hold on the last frame. Captions are the line in a pill, one phrase per part. Pace is one `tempo`
setting.

## Done when

- Every mark's frame was checked (step 4).
- `beat-<id>` renders without warnings about uncovered cues or missing footage.
- The beat is listed in at least one version, and the storyboard row matches what was built.

## Known gaps (fix in the library, not per project)

- No built-in login helper or frame-at-mark check; steps 3–4 above are done by hand.
- Beats hard-code footage seconds and pixel regions, so a re-record means adjusting them by hand.
