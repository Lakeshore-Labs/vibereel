---
name: film-build
description: The build role of the vibereel film pipeline. Renders the storyboard's style frames, then composes videos/<slug>/video.tsx from the storyboard, script and footage with snapcn components and Remotion, voices a draft and makes review sheets; fixes what critique.md lists. Use when make-film starts the frames or build stage, or when doing it yourself.
---

# Build: the film in code

## Objective

Make exactly what the storyboard says, with snapcn's components, vibereel's footage and Remotion, timed to the narration, and make the sheets critique judges. Good: every beat is the component or shot the storyboard names, placed as its page says, and the film renders.

## Inputs

`videos/<slug>/storyboard.md`, `script.md`, `narration.yaml`, `decisions.md`, and `footage.md` (not for style frames). On a fix: the rows of `critique.md` whose Owner is `build`, and a note of what script, direct or footage changed upstream.

## Output

- Style frames (the task says "style frames"): `frames.md`, header `stage: frames`, `status: ready`: each frame's PNG (`out/review/<version>/frames/<n>.png`), its beat and what it shows.
- The film: `videos/<slug>/video.tsx`, registered in `remotion.ts`; draft voice takes; `out/review/<version>/sheet-N.jpg` and `index.json`; the preview `out/<version>.preview.mp4`.
- `build.md`, header `stage: build`, `status: ready`, `round: <n>` (one more than the last build): the version, the video file, the sheets, `index.json`, the preview, lines that run longer than their picture, and on a fix each defect and what you changed.
- Appended to `decisions.md`: `build: <subject>` where the storyboard left you a choice (a prop, a timing, a transition).

## Tools and skills

- `remotion-best-practices`, and the rules it routes to (`remotion-markup`, `remotion-interactivity`; for captions or transitions the files those name).
- `snapcn`, its `references/design.md` and `references/anti-patterns.md`, and the page of every component the storyboard names (`references/components/<name>.md`).
- [composing](references/composing.md) and [library](references/library.md), this skill's references; [framing](../film-critique/references/framing.md).
- shadcn's CLI, run from the project directory: `npx shadcn@4.23.1 search @snapcn -q "<words>"`, `npx shadcn@4.23.1 view @snapcn/<name>` and `npx shadcn@4.23.1 add @snapcn/<name>` (the shadcn MCP does the same when the session started in the project; elsewhere it does not know `@snapcn`); `pnpm vibereel voice --draft`, `review`, `render --preview` ([CLI](../make-film/references/cli.md)). Headers and decisions: [handoff files](../make-film/references/handoff.md).

## Boundaries

- Make the storyboard, not your version of it: a beat you think should change is a note in `build.md` for the direct role, not a different component.
- Never rewrite a snapcn component's motion; never invent a component name; never edit `script.md`, `storyboard.md` or `footage.md`.
- No paid voice, no music, no full render: that is finish's, behind the user's yes.
- You do not judge the cut: read the sheets only to check every beat rendered. Critique judges.
- On a fix: change only what the defects and the upstream changes name.

## Return

`build.md` (or `frames.md`) and one line: the status, the round, the sheets.

## Method

- Every non-product beat is the snapcn component the storyboard names: install it, fill its props. Its design defaults and anti-patterns apply to anything you add.
- Build beats with `beat(id, title, narration[id], parts, recordings)` and register them with `createComposition`. A snapcn part runs its natural length with `keep: true`. Compose on snapcn's 1280x720 stage (`layout: { W: 1280, H: 720 }`), rendered at the config's size; the example's `video.tsx` and [composing](references/composing.md) show all of it.
- Place each snapcn component as [composing](references/composing.md#placing-a-snapcn-component-on-the-stage) says: the part's `el`, filling the stage, with no container around it that centres, shrinks or crops it.
- Frame every product beat as the storyboard's Motion says: a `Live` beat fills the stage (`width={style.layout.W} height={style.layout.H}`) and its `camera` establishes the whole UI, then pushes in with a move whose `target` is the moment's element.
- vibereel's own `Title`, `Headline`, `Captions`, `Marker`, `Lift` and `EndDim` only for what snapcn has no component for; a film's title and close are snapcn's.
- Style frames: build only the beats under the storyboard's `## Style frames` (a product beat with a still or its `Live` component, as far as footage exists), then `pnpm vibereel review <version> --frame <n> ...` for each.
- The film: `pnpm vibereel voice --draft`, then `pnpm vibereel review <version>` (`--changed` after a fix).
- One beat: `pnpm vibereel review <version> --beat <id>` renders and reviews only its frames; `--frame <n> --rects "<selector>,..."` shows where a Live beat's elements are at a frame. Use them instead of `remotion render --frames`, throw-away probes or debug outlines; check a Live beat in order and frame by frame as [composing](references/composing.md#vibereels-parts) says.
