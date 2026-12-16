# Getting started

[README](../../../README.md) · [Getting started](getting-started.md) · [Recording](../../film-footage/references/recording.md) · [Narration](../../film-finish/references/narration.md) · [Composing](../../film-build/references/composing.md) · [CLI](cli.md) · [Library](../../film-build/references/library.md)

## Requirements

A Mac with Node 22.18 or newer, pnpm 10 or newer, Google Chrome and FFmpeg (`brew install ffmpeg`, which includes `ffprobe`).

## Install the plugin

The plugin gives your agent the `make-film` skill, the film pipeline's role skills (`film-research`, `film-script`, `film-direct`, `film-footage`, `film-build`, `film-critique`, `film-finish`) and, in Claude Code, an agent per role, plus two MCP servers, shadcn's and Playwright's, in every folder.

- Claude Code: `/plugin marketplace add Lakeshore-Labs/vibereel`, then `/plugin install vibereel@vibereel`. From a shell: `claude plugin marketplace add Lakeshore-Labs/vibereel && claude plugin install vibereel@vibereel`.
- Codex: `codex plugin marketplace add Lakeshore-Labs/vibereel && codex plugin add vibereel@vibereel`.
- Any other agent: `npx skills add Lakeshore-Labs/vibereel -g` installs the skills for your user (the agent then does each role itself, in order) ([skills CLI](https://www.npmjs.com/package/skills)); add the MCP servers as in [Start agents in the project](#start-agents-in-the-project).

Then **ask your agent to make a video of your product**, from the product's folder, in a new session. `make-film` sets up a vibereel project (`vibereel init`, `pnpm install`), walks your product, agrees the scenes with you, records the app or films its React components, voices the narration, checks the result and renders it. Ask for the [staged pipeline](pipeline.md) to have each stage done by a fresh agent, with files for you to approve.

## Try it by hand (10 minutes)

The commands the agent runs, to try vibereel yourself. No app, no recording and no API key: the example video is a snapcn title (`announce-title`), a small React component filmed with `Live`, and a snapcn close (`wordmark-cut`), narrated with the free macOS voice.

1. **Make a project** with the vibereel release, packed and attached to its GitHub Release (nothing to build):

   ```sh
   pnpm dlx https://github.com/Lakeshore-Labs/vibereel/releases/download/v0.4.0/lakeshore-labs-vibereel-0.4.0.tgz init my-films
   ```

2. **Install it**. Its `package.json` depends on the same release tarball, and `pnpm install` also installs the agent skills:

   ```sh
   cd my-films
   pnpm install
   ```

3. **Narrate** the example with the free draft voice (macOS `say`): `pnpm vibereel voice --draft`.
4. **Look** at it in Remotion Studio: `pnpm studio`, then open the `example` composition at the address it prints.
5. **Render a preview**, half size and fast: `pnpm vibereel render example --preview` writes `out/example.preview.mp4`. The first render downloads Remotion's headless browser.
6. **Review** it as stills: `pnpm vibereel review example` prints `out/review/example/sheet-1.jpg`, the frames where the picture changes, each labelled with its time and line.
7. **Edit**: change the title's copy (`AnnounceTitle`'s props) in `videos/example/video.tsx` or a line in `videos/example/narration.yaml` (then `pnpm vibereel voice --draft` again), and run `pnpm vibereel review example --changed` to see only what changed.
8. **Render** the final film: `pnpm vibereel render example` writes `out/example.mp4`.

To have an agent make films here, ask for the film: the `make-film` skill (from the plugin, or the project's skills when the agent starts in `my-films`) takes it from script to render. For the real voice, put `ELEVENLABS_API_KEY` in `.env` (copy `.env.example`) and run `pnpm vibereel voice` without `--draft`.

Each command checks what it needs and says the fix in one line: Google Chrome (`pnpm exec playwright install chrome`), Playwright's FFmpeg for `record` (`pnpm exec playwright install ffmpeg`), FFmpeg on PATH for `voice --draft`, `review`, `record` and `master`, Node and pnpm versions (`engines`), `ELEVENLABS_API_KEY` for `voice` without `--draft`, and macOS for `--draft`.

## Record your own app

1. Set `APP_ORIGIN` in `.env` (`https://app.example.com`) and uncomment `baseUrl: $APP_ORIGIN` under `defaults` in `vibereel.config.yaml`.
2. Install Playwright's FFmpeg, which the recorder captures with: `pnpm exec playwright install ffmpeg`.
3. If the app needs a sign-in, `pnpm vibereel login app` opens Chrome at `$APP_ORIGIN`: sign in, close the window, and add `auth: app` to the recording.
4. Edit `recordings/app.yaml` (webreel steps; see [Record](../../film-footage/references/recording.md)). The plugin's Playwright MCP lets an agent open the app and find the selectors first.
5. `pnpm vibereel record recordings/app.yaml` writes `.vibereel/captures/app/`. A beat plays it with `<Bleed src="app" rec={recs.app} camera="auto" />`, naming `['app']` as its recordings (see [Compose](../../film-build/references/composing.md)).

## Show a React product with Live

When the product's UI is React, film its components instead of recording the app: the example's `tasks` beat does this with `components/task-list.tsx`. Import the product's components from its source, fake its data layer in memory, and drive them with acts at frames: `typeText`, `click`, `dblclick`, `point`, `run`. A `camera` establishes the whole UI and pushes in on the element that matters. Every frame is the same however it is reached, so previews, reviews and renders agree. See `Live` under [Compose](../../film-build/references/composing.md).


## Start a project

```sh
pnpm dlx https://github.com/Lakeshore-Labs/vibereel/releases/download/v0.4.0/lakeshore-labs-vibereel-0.4.0.tgz init my-product-videos
```

From a vibereel checkout (`pnpm install --frozen-lockfile && pnpm build`), `node scripts/cli.mjs init <dir>` does the same.

If vibereel is already a dependency, run `pnpm exec vibereel init [dir]`. `init` never overwrites a file. It writes:

```
vibereel.config.yaml     theme, voice, defaults (fps, size; baseUrl: $APP_ORIGIN to record your app); $VAR from the environment or .env
remotion.ts              the Remotion entry: every video's compositions
remotion.config.ts       entry, public dir .vibereel/, YAML imported as data, the @/ alias
modules.d.ts             types for YAML and asset imports
components.json          shadcn and snapcn (@snapcn registry) components go to components/
components/task-list.tsx the example's React component, filmed with Live
components/snap-cn/      snapcn components (announce-title, wordmark-cut), and lib/snap-cn-ui/ their shared core
assets/                  logo, fonts, music: imported by the videos
recordings/app.yaml      an example recording of your own app (the example video does not use it); include/ holds shared steps
videos/example/          video.tsx and narration.yaml: snapcn title, Live beat, snapcn close; no app, recording or key
.gitignore               node_modules/ .vibereel/ .auth/ out/ .env .env.* (but not .env.example)
.env.example             ELEVENLABS_API_KEY, APP_ORIGIN: neither needed for the example
README.md                what goes where, and the commands
AGENTS.md, CLAUDE.md     for agents that start in the project: the make-film skill, the handoff files, ask before spending
.codex/agents/<role>.toml the film pipeline's roles for Codex (init --agents writes them again)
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

In the project, `pnpm install` also installs the agent skills: `make-film` and the `film-<role>` skills from this package (the same skills the plugin ships), plus the Remotion, snapcn and ElevenLabs skills this package declares in its `skills` field (pinned commits). The [skills CLI](https://www.npmjs.com/package/skills) (`skills experimental_sync`) links them into `.claude/skills` and `.agents/skills` and records them in `skills-lock.json`.

```sh
pnpm install
pnpm vibereel voice --draft
pnpm studio
pnpm vibereel render example --preview
pnpm vibereel review example
pnpm vibereel render example
```

## Start agents in the project

In Claude Code the plugin's agents (`vibereel:research`, `vibereel:script`, …) run the roles; in Codex the roles are the project's `.codex/agents/<role>.toml`, which Codex loads when a session starts in the project and the project is trusted (Codex asks the first time; `projects."<path>".trust_level = "trusted"` in `~/.codex/config.toml`). Without either, the agent does each role itself.

An agent loads its skills and MCP servers when a session starts. The plugin ([Install the plugin](#install-the-plugin)) is installed for your user, so `make-film` and the two MCP servers are there in every folder. The other skills (Remotion, snapcn, ElevenLabs) belong to the project: `pnpm install` puts them in `.claude/skills` (Claude Code) and `.agents/skills` (Codex), pinned in `skills-lock.json`, and an agent loads them when it starts in the project directory, the one with `vibereel.config.yaml` (in `product/video`, not at the repository root above it). An agent that started elsewhere, or before `pnpm install`, reads their `SKILL.md` files when `make-film` reaches a step that needs one; a new session in the project has them all.

The plugin's `.mcp.json` gives the agent two MCP servers, pinned: shadcn's (`npx shadcn@4.23.1 mcp`, [docs](https://ui.shadcn.com/docs/mcp)) to search and install components from the registries in `components.json`, `@snapcn` included, and Playwright's (`npx @playwright/mcp@0.0.86`, [README](https://github.com/microsoft/playwright-mcp)) to open the app and find selectors before writing a recording. Without the plugin (the skill from the skills CLI), add them once for your user. Claude Code: `claude mcp add -s user shadcn -- npx shadcn@4.23.1 mcp` and `claude mcp add -s user playwright -- npx @playwright/mcp@0.0.86`. Codex, in `~/.codex/config.toml`:

```toml
[mcp_servers.shadcn]
command = "npx"
args = ["shadcn@4.23.1", "mcp"]

[mcp_servers.playwright]
command = "npx"
args = ["@playwright/mcp@0.0.86"]
```
