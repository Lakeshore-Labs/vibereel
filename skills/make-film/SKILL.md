---
name: make-film
description: Use when making or changing a product film with vibereel — a new project, a new video or beat, a recording, narration, music, an audience version or a render. Covers the script → storyboard → record → compose → voice → render workflow and its conventions.
---

# Make a film with vibereel

A vibereel film is built with snapcn's components and Remotion, following their own skills. vibereel adds what they lack: footage of the real product (recordings with redaction, or its React components filmed with `Live`), narration timed to the picture, and review sheets. Every beat that is not the product is a snapcn component; every product beat is vibereel footage.

A project holds recordings (`recordings/<name>.yaml`) and videos (`videos/<slug>/video.tsx`, with `narration.yaml` beside it). `vibereel.config.yaml` holds the theme, voice and defaults. Generated files go to `.vibereel/` and renders to `out/`; neither is committed. Each step below names what to read before it: read it then, not from memory.

## Order of work

Follow these in order. Do not skip ahead to writing a video.

1. **Learn the product.** Read its README and docs, then open its UI package: its `package.json` (what the UI is built on) and the components a film would show. Look for a way to feed those components fake data before choosing a recording: the UI library's own runtime or mock hooks (assistant-ui's `useExternalStoreRuntime` or `useLocalRuntime` with a scripted adapter, a react-query client with seeded data), or mocks and fixtures already in the repo's tests. If one exists, film the real components with `Live`; record only when none does (see Footage).
2. **Write the brief** (see Brief) and show it to the user. **Stop and wait** for them to confirm or correct it. If no one can answer, end your turn with the brief: do not build a film on a brief nobody confirmed.
3. Plan, then footage, compose, voice with `--draft`, and review, until every beat shows the real product, framed and readable, and every other beat is a snapcn component.
4. Full render, then ask before anything that spends or publishes.

The example video from `init` shows how a film is built (snapcn title, `Live` product beat, snapcn close). It is a smoke test that the tools work: do not build the film by editing it, replace it.

## Find or make the project

The project is the directory with `vibereel.config.yaml`: the current directory, or one below it (`find . -name vibereel.config.yaml -not -path '*/node_modules/*'`). If there is none, read [getting started](references/getting-started.md), then make one where the user wants it (for a product, a `video/` folder in its repository; ask when unsure):

1. `pnpm dlx https://github.com/Lakeshore-Labs/vibereel/releases/download/v0.1.3/lakeshore-labs-vibereel-0.1.3.tgz init <dir>`. In a vibereel checkout, `node scripts/cli.mjs init <dir>` does the same.
2. `cd <dir> && pnpm install`. It installs vibereel and the upstream skills.

Its example renders with no app, recording or API key: `pnpm vibereel voice --draft`, then `pnpm vibereel review example`. Recording an app also needs `pnpm exec playwright install ffmpeg`. When a command stops on a missing prerequisite, it prints the fix: run it, or tell the user. Run every command from the project directory; `pnpm vibereel` alone lists them ([CLI](references/cli.md)).

## The upstream skills

`pnpm install` puts snapcn's, Remotion's and ElevenLabs' skills, and the `copywriting` and `ad-creative` skills, in the project at `.claude/skills/<name>/` (`.agents/skills/` for Codex). An agent loads skills only from the directory its session started in, so yours may not be loaded. **Open these files directly** at the step that names them, with the files they point to; do not work from memory of them. Paths below are relative to the project.

The vibereel plugin adds two MCP servers: shadcn's (search and install components, `@snapcn` included) and Playwright's (look at the app and find selectors before recording; never to make footage). Without them, [getting started](references/getting-started.md) gives their config; meanwhile use `.claude/skills/snapcn/references/components/index.md` and `pnpm exec playwright codegen <url>`.

## Brief

Before writing anything, learn the product from what is already there: its README, docs, UI and code. Then draft the brief: audience, one-line pitch, length, what the film must show, and the look.

1. Show the user the drafted brief and ask them to confirm or correct it, in one message. Ask only what the repository cannot tell you: which environment or account to record, its sign-in, and whether to spend on voice or music. Never ask what the product's own docs answer.
2. Always ask before spending ElevenLabs credits (`voice` without `--draft`, music), recording a signed-in app, or pushing or publishing anything.

## Plan

Before writing the script or the storyboard, open and read these two files in full, by path (the components index is their catalogue, not a substitute for them):

- `.claude/skills/snapcn/SKILL.md`, snapcn's umbrella skill, then its `references/anatomy.md`, `references/archetypes/index.md` (and the archetype it routes you to) and `references/components/index.md`.
- `.claude/skills/remotion-product-demo/SKILL.md`: every vibereel film shows a product, and this is how a product beat is shot (find the one moment, push the camera in on it).

Then the film skill that matches the brief, if it is not a walkthrough: `.claude/skills/remotion-launch-video/SKILL.md` (a launch or announcement) or `.claude/skills/remotion-explainer-video/SKILL.md` (a narrated explainer). `remotion-motion-graphics`, `remotion-kinetic-typography` and `remotion-logo-animation` cover those beats.

1. In `script.md`: the audience, the one-line pitch, the one moment (product-demo's step 1: the action only this product does), three storylines and the one you pick, and the story in beats, each with a `Screen:`, a `VO:` and an `On screen:` line. Follow the film skill's beat order and rules.
   - Read [script](references/script.md) first and write the narration and on-screen copy by it.
   - Build the opening with `.claude/skills/ad-creative/references/hook-system.md`: an opening move, and the screen, spoken line and caption written together.
   - Then check every line against `.claude/skills/copywriting/SKILL.md` (its three-question gate and No AI Tells) and fix it from the facts, or flag it `[NEED: ...]`.
2. In `storyboard.md`: the film skill's beat table, one row per beat: Beat, Component, Frames, Footage, Motion. Each non-product beat names one snapcn component from the index, budgeted to its natural length for its content (the Length column, and the rule on the component's page). Each product beat names its vibereel footage (`Bleed` or `Lift` over a named recording, or `Live`) and, under Motion, its camera: the wide shot, the element it pushes in on, and when. A product beat is full-frame footage, or footage placed in a snapcn scene (`laptop-frame`, `phone-frame`, `screen-recording` with `cursor-track`); any headline, label or caption on it is a snapcn component too. Do not design your own layout around the footage (a headline beside a card, a custom frame): that is what snapcn is for.
   - For every beat, search the registry with the shadcn MCP (or the components index) before deciding, and add a Searched column with what you looked at. Write a component yourself only when none fits, and say why in that column.
3. Get the user's review of the script and storyboard before recording.

## Footage

Footage is vibereel's job. Read [recording](references/recording.md) and [framing](references/framing.md). Choose, in this order: `Live` when the product's UI is React components whose data layer is easy to fake (no recording); a recording against the product's own demo mode or fake backend; the live app last (a sign-in, real data to redact, takes that can fail).

1. Look at the page with the Playwright MCP first, for its selectors (roles and accessible names: `role=button[name="Run"]`). Write `recordings/<name>.yaml` (start from `recordings/app.yaml`) in webreel's steps, with a `label` on every step a beat points at and a labelled `pause` of 1.5–3 s on every state to read.
2. Privacy first: list every element that shows a name, email, account id or hostname under `redact`, then check the footage anyway. A signed-in app needs `pnpm vibereel login <app>` and `auth: <app>`.
3. `pnpm vibereel record recordings/<name>.yaml` writes `.vibereel/captures/<name>/raw.mp4` and `events.json`. Check the take; re-record one that shows a spinner, an error, a login page or the wrong result.

How this maps onto snapcn's product-demo skill: its `public/recording.mp4` is `staticFile('captures/<name>/raw.mp4')` here (the public dir is `.vibereel/`). `Bleed` *is* its `screen-recording` (camera) and `cursor-track` (clicks), with the camera and clicks computed from the recording's `events.json`. Use `Bleed`, or snapcn's `screen-recording`, `laptop-frame` or `cursor-track` directly with that `src` when the storyboard calls for their shot.

## Compose

Before writing Remotion code, read `.claude/skills/remotion-best-practices/SKILL.md` and the rules it routes to (`remotion-markup`, `remotion-interactivity`, and for captions or transitions the files those name). Then read [composing](references/composing.md) and [library](references/library.md).

- Follow snapcn's rules, from its skill and the film skill: every non-product beat is a snapcn component; never invent a component name (only names in the index install); fill props, never rewrite the component's motion; its design defaults (`references/design.md`) and `references/anti-patterns.md` apply to anything you add. Install with `npx shadcn@latest add @snapcn/<name>` (the shadcn MCP finds and shows them). Write a component yourself only when snapcn has none for the job, and say so.
- vibereel times the film to the narration: build beats with `beat(id, title, narration[id], parts, recordings)` and register them with `createComposition`. A snapcn part runs its natural length with `keep: true`. Compose on snapcn's 1280x720 stage (`layout: { W: 1280, H: 720 }`), rendered at the config's size. The example's `video.tsx` and [composing](references/composing.md) show all of it.
- Place snapcn components as [composing](references/composing.md) says: the component is the part's `el`, filling the stage, with no container around it that centres, shrinks or crops it. Its framing (a word wider than the frame, chips stepping off the top, a camera flying between stations) is its design: read its page before calling it wrong, keep its stations, and fit your content to it (or pick another component).
- Frame every product beat as [framing](references/framing.md) shows: the region that changes large and readable, pushed in on or lifted. A `Live` beat fills the stage (`width={style.layout.W} height={style.layout.H}`) and its `camera` establishes the whole UI, then pushes in on the moment that matters with a move whose `target` is that element.
- vibereel's own `Title`, `Headline`, `Captions`, `Marker`, `Lift` and `EndDim` remain for what snapcn has no component for; a film's title and close are snapcn's.

## Voice

Read [narration](references/narration.md) and, for the paid voice's settings (model, stability, similarity), `.claude/skills/text-to-speech/SKILL.md`. Music and sound: `.claude/skills/music/SKILL.md`, `.claude/skills/sound-effects/SKILL.md`; a bad key: `.claude/skills/setup-api-key/SKILL.md`.

1. Write each beat's line in `videos/<slug>/narration.yaml`, keyed by beat id. In the beat, `say` phrases cover the line's words in order.
2. `pnpm vibereel voice --draft` for free macOS `say` takes while timing the cut.
3. The paid voice, after the user agrees: `pnpm vibereel voice --preflight` (0 credits), then `pnpm vibereel voice [slug]`. Unchanged lines are never voiced again.

## Review

Do not wait for a full render. After each change, run `pnpm vibereel review <version> --changed` and read each `out/review/<version>/sheet-N.jpg` it prints; `--frame <n> ...` renders exact frames full size. Judge every sheet by:

- snapcn's render-audit and review criteria (in the film skill you read: layout, readability at 720p, pacing, brand), its design defaults (`.claude/skills/snapcn/references/design.md`) and anti-patterns (`references/anti-patterns.md`). A title, logo or text beat drawn by hand where a snapcn component fits is a defect.
- [framing](references/framing.md): a small subject, an unframed full-screen UI or a mostly empty frame needs a push, a `Lift` or a cut. A product beat with no push on its moment is unfinished.
- Placement: a snapcn component that looks oversized, cropped or off-centre is either its design (check its page and a frame of it alone) or a container you put around it, a station you skipped or content too long for it.
- Privacy: read the visible text in every frame for names, emails, paths and hostnames; redact or re-record.

For motion, timing and sound, watch `out/<version>.preview.mp4`.

## Render and deliver

Render in full only at the end: `pnpm vibereel render <version>` (`--master` for -16 LUFS, -1.5 dBTP). Before rendering music or the paid voice, or publishing, ask.
