# Product videos

Made with [vibereel](https://github.com/Lakeshore-Labs/vibereel). `pnpm install` also installs the agent skills (make-film, Remotion, snapcn, ElevenLabs) through the skills CLI; they are recorded in `skills-lock.json`.

## Quickstart

You need macOS, Node 22.18 or newer, pnpm 10 or newer, Google Chrome and FFmpeg (`brew install ffmpeg`). The example video (`videos/example/`: snapcn's `announce-title`, then `components/task-list.tsx` filmed with `Live`, then snapcn's `wordmark-cut`) needs no app, no recording and no API key.

```sh
pnpm install
pnpm vibereel voice --draft              # narrate with the free macOS voice
pnpm studio                              # look at it in Remotion Studio
pnpm vibereel render example --preview   # out/example.preview.mp4, half size and fast
pnpm vibereel review example             # out/review/example/sheet-1.jpg: the frames where the picture changes
# edit videos/example/video.tsx or narration.yaml, then:
pnpm vibereel review example --changed   # only what changed (voice --draft again after a narration edit)
pnpm vibereel render example             # out/example.mp4
```

Each command checks what it needs (Chrome, FFmpeg, an API key) and prints the one-line fix when something is missing. `pnpm vibereel` lists every command.

## Start agents here

Agents load skills when a session starts, from the directory they start in. Install the vibereel plugin once (Claude Code: `/plugin marketplace add Lakeshore-Labs/vibereel`, then `/plugin install vibereel@vibereel`; Codex: `codex plugin marketplace add Lakeshore-Labs/vibereel`, then `codex plugin add vibereel@vibereel`): it gives every session the `make-film` skill and two MCP servers, shadcn's (find components, @snapcn included) and Playwright's (look at the app, find selectors). The other skills are this project's, in `.claude/skills` and `.agents/skills`: they load when an agent starts in this directory, not a parent (if this project sits inside a repository, say `product/video`, start the agent in `product/video`). Without the plugin, add the two servers yourself: Claude Code, `claude mcp add -s user shadcn -- npx shadcn@4.23.1 mcp` and `claude mcp add -s user playwright -- npx @playwright/mcp@0.0.86`; Codex, in `~/.codex/config.toml`, `[mcp_servers.shadcn]` (`command = "npx"`, `args = ["shadcn@4.23.1", "mcp"]`) and `[mcp_servers.playwright]` (`command = "npx"`, `args = ["@playwright/mcp@0.0.86"]`).

## What goes where

| Path | What | In Git |
|---|---|---|
| `vibereel.config.yaml` | theme, voice, defaults; `$VAR` from `.env` | yes |
| `recordings/<name>.yaml` | what the browser does (webreel steps), `include/` for shared steps; `app.yaml` is an example | yes |
| `videos/<slug>/video.tsx`, `narration.yaml` | the video and its narration | yes |
| `components/`, `lib/`, `assets/` | project and snapcn components (`npx shadcn@latest add @snapcn/<name>`: `components/snap-cn/`, their core in `lib/snap-cn-ui/`), logo, fonts, music | yes |
| `.auth/<name>.json` | browser sign-ins (Playwright storageState) | no: holds session cookies |
| `.vibereel/` | captures and voice takes (generated) | no |
| `out/` | renders | no |

## Record your own app

```sh
cp .env.example .env                         # set APP_ORIGIN; uncomment baseUrl: $APP_ORIGIN in vibereel.config.yaml
pnpm exec playwright install ffmpeg          # the recorder captures with Playwright's FFmpeg
pnpm vibereel login app                      # sign in once at $APP_ORIGIN (SSO included), close the window
pnpm vibereel record recordings/app.yaml     # to .vibereel/captures/app/; a recording names its sign-in with auth: app
```

A beat plays it with `<Bleed src="app" rec={recs.app} camera="auto" />` and names `['app']` as its recordings. Run `pnpm vibereel login app` again when the session expires (a recording that lands on a login page has an expired one).

**Each take starts in a fresh browser session.** First-visit tips, cookie banners and remembered UI state (zoom, collapsed panels) appear as a new user sees them: add steps that dismiss or set them before the first labelled step.

## Show a React product with Live

When the product is React, film its own components instead of recording: import them from its source, fake its data layer in memory, and drive them with acts at frames (`typeText`, `click`, `dblclick`, `point`, `run`), as `videos/example/video.tsx` does with `components/task-list.tsx`.

## The real voice

Set `ELEVENLABS_API_KEY` in `.env` and `voice.id` in `vibereel.config.yaml`, run `pnpm vibereel voice --preflight` (free), then `pnpm vibereel voice`. Unchanged lines are never voiced again. `pnpm vibereel render example --master` also writes `out/example.mastered.mp4` at -16 LUFS.
