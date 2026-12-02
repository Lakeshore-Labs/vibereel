# Product videos

Made with [reelvibe](https://github.com/Lakeshore-Labs/reelvibe). `pnpm install` also installs the agent skills (make-film, Remotion, snapcn, ElevenLabs) through the skills CLI; they are recorded in `skills-lock.json`.

## Start agents here

Run Claude Code or Codex from this directory, not a parent: the skills are in `.claude/skills` and `.agents/skills` here, and an agent loads its project skills from the directory it starts in. If this project sits inside a repository (say `product/video`), start the agent in `product/video`, not at the repository root.

## What goes where

| Path | What | In Git |
|---|---|---|
| `reelvibe.config.yaml` | theme, voice, defaults; `$VAR` from `.env` | yes |
| `recordings/<name>.yaml` | what the browser does (webreel steps), `include/` for shared steps | yes |
| `videos/<slug>/video.tsx`, `narration.yaml` | the video and its narration | yes |
| `components/`, `assets/` | project and snapcn components (`npx shadcn add @snapcn/<name>`), logo, fonts, music | yes |
| `.auth/<name>.json` | browser sign-ins (Playwright storageState) | no: holds session cookies |
| `.reelvibe/` | captures and voice takes (generated) | no |
| `out/` | renders | no |

## Make a video

```sh
cp .env.example .env                         # APP_ORIGIN, ELEVENLABS_API_KEY
pnpm reelvibe login app                      # sign in once at $APP_ORIGIN (SSO included), close the window
pnpm reelvibe record recordings/<name>.yaml  # recording files name their sign-in with auth: app
pnpm reelvibe voice --draft                  # free macOS voice; drop --draft for ElevenLabs
pnpm studio                                  # compose and preview (remotion studio)
pnpm reelvibe review <video> --changed       # sheets of the frames that changed, from a fast preview render
pnpm reelvibe render <video> --master        # out/<video>.mp4 and out/<video>.mastered.mp4
```

`pnpm reelvibe` lists every command. Run `pnpm reelvibe login app` again when the session expires (a recording that lands on a login page has an expired one).

**Each take starts in a fresh browser session.** First-visit tips, cookie banners and remembered UI state (zoom, collapsed panels) appear as a new user sees them: add steps that dismiss or set them before the first labelled step.
