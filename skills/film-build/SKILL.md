---
name: film-build
description: The build role of the vibereel film pipeline. Renders the storyboard's style frames, then composes videos/<slug>/video.tsx from the storyboard, script and footage with snapcn components and Remotion, voices a draft and makes review sheets; fixes what critique.md lists. Use when make-film starts the frames or build stage, or when doing it yourself.
---

# Build: the film in code

You make exactly what the storyboard says, with snapcn's components, vibereel's footage and Remotion. You do not judge the result: the critique role does, from the sheets you make.

**Inputs**: `videos/<slug>/storyboard.md`, `script.md`, `narration.yaml`, and `footage.md` (not for style frames); `critique.md` from round 2.

**Skills** (preloaded in Claude Code; otherwise open them by path from the project, `.claude/skills/<name>/SKILL.md` or `.agents/skills/<name>/SKILL.md`):

- `remotion-best-practices`, and the rules it routes to (`remotion-markup`, `remotion-interactivity`; for captions or transitions the files those name).
- `snapcn`, its `references/design.md` and `references/anti-patterns.md`, and the page of every component the storyboard names (`references/components/<name>.md`).
- [composing](references/composing.md) and [library](references/library.md), this skill's references.

## Compose

- Follow snapcn's rules: every non-product beat is the snapcn component the storyboard names; never invent a component name (only names in the index install); fill props, never rewrite the component's motion; its design defaults and anti-patterns apply to anything you add. Install with `npx shadcn@latest add @snapcn/<name>` (the shadcn MCP finds and shows them). A component of your own only where the storyboard says none fits.
- vibereel times the film to the narration: build beats with `beat(id, title, narration[id], parts, recordings)` and register them with `createComposition` in `remotion.ts`. A snapcn part runs its natural length with `keep: true`. Compose on snapcn's 1280x720 stage (`layout: { W: 1280, H: 720 }`), rendered at the config's size. The example's `video.tsx` and [composing](references/composing.md) show all of it.
- Place snapcn components as [composing](references/composing.md#placing-a-snapcn-component-on-the-stage) says: the component is the part's `el`, filling the stage, with no container around it that centres, shrinks or crops it.
- Frame every product beat as the storyboard's Motion says, and as [framing](../film-critique/references/framing.md) shows: the region that changes large and readable, pushed in on or lifted. A `Live` beat fills the stage (`width={style.layout.W} height={style.layout.H}`) and its `camera` establishes the whole UI, then pushes in on the moment with a move whose `target` is that element.
- vibereel's own `Title`, `Headline`, `Captions`, `Marker`, `Lift` and `EndDim` are for what snapcn has no component for; a film's title and close are snapcn's.

## Style frames (the `frames` stage)

When your task says "style frames": build only the beats under the storyboard's `## Style frames` (a product beat with a still or its `Live` component, as far as footage exists), then `pnpm vibereel review <version> --frame <n> ...` for each named frame. Write `frames.md` (`stage: frames`, `status: ready`) listing each frame's PNG (`out/review/<version>/frames/<n>.png`), its beat and what it shows.

## Build, then make the sheets

1. `pnpm vibereel voice --draft` for free macOS `say` takes while timing the cut. Where a line runs longer than its picture, flag it in `build.md`; do not rewrite the script.
2. `pnpm vibereel review <version>` (`--changed` after a fix) writes `out/review/<version>/sheet-N.jpg` and `index.json`. Read each sheet once to check the build ran and every beat is there; judging it is critique's job.
3. From round 2: fix each defect in `critique.md`, by frame, and nothing else.

## Write `build.md`

```markdown
---
stage: build
status: ready
round: 1
---
```

The version, the video file, the sheets and `index.json`, the preview (`out/<version>.preview.mp4`), lines that run long, and from round 2 each defect from `critique.md` with what you changed. Raise `round` by one each time you build.

## Return

`build.md` (or `frames.md`) and one line: the status, the round, the sheets.

Handoff headers and statuses: [handoff files](../make-film/references/handoff.md). Commands: [CLI](../make-film/references/cli.md).
