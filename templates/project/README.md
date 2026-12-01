# Product videos

Made with [Video Vibe](https://github.com/Lakeshore-Labs/video-vibe). `pnpm install` also installs the agent skills (make-film, Remotion, snapcn, ElevenLabs) through the skills CLI; they are recorded in `skills-lock.json`.

## What goes where

| Path | What | In Git |
|---|---|---|
| `video-vibe.config.yaml` | theme, voice, defaults; `$VAR` from `.env` | yes |
| `recordings/<name>.yaml` | what the browser does (webreel steps), `include/` for shared steps | yes |
| `videos/<slug>/video.tsx`, `narration.yaml` | the video and its narration | yes |
| `components/`, `assets/` | project and snapcn components (`npx shadcn add @snapcn/<name>`), logo, fonts, music | yes |
| `.auth/<name>.json` | browser sign-ins (Playwright storageState) | no: holds session cookies |
| `.video-vibe/` | captures and voice takes (generated) | no |
| `out/` | renders | no |

## Make a video

```sh
cp .env.example .env                                              # APP_ORIGIN, ELEVENLABS_API_KEY
npx playwright codegen --save-storage=.auth/app.json "$APP_ORIGIN"  # sign in once (SSO included), close the window
pnpm record recordings/<name>.yaml                                # recording files name their sign-in with auth: app
pnpm voice --draft                                                # free macOS voice; drop --draft for ElevenLabs
pnpm studio                                                       # compose and preview
pnpm render <video> out/<video>.mp4
```

Re-save a sign-in when its session expires (a recording that lands on a login page has an expired one).

**Each take starts in a fresh browser session.** First-visit tips, cookie banners and remembered UI state (zoom, collapsed panels) appear as a new user sees them: add steps that dismiss or set them before the first labelled step.
