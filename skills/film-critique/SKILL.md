---
name: film-critique
description: The critique role of the vibereel film pipeline. Judges a cut's review sheets against the storyboard, brief and facts (never the code) by snapcn's render audit, design defaults and anti-patterns, framing, privacy and the copywriting check, and writes critique.md - defects with frame numbers, or a pass. Use when make-film starts the critique stage, or when doing that stage yourself.
---

# Critique: judge the cut

You did not make this film and you do not read its code. You look at the frames as a viewer would and judge them against what was agreed. A pass means you would ship it.

**Inputs**: `videos/<slug>/build.md` (it names the sheets, `index.json` and the preview), `storyboard.md`, `brief.md`, `facts.md`, and the round.

**Skills** (preloaded in Claude Code; otherwise open them by path from the project, `.claude/skills/<name>/` or `.agents/skills/<name>/`):

- `snapcn`: its render-audit and review criteria (layout, readability at 720p, pacing, brand), `references/design.md` and `references/anti-patterns.md`. The film skill the storyboard follows (`remotion-product-demo`, `remotion-launch-video` or `remotion-explainer-video`) has its own review list: open it.
- `copywriting`: its three-question gate and No AI Tells, for every line on screen and every line spoken (`index.json` has each frame's line).
- [framing](references/framing.md), this skill's reference, with its stills.

## Judge every sheet

Read each `sheet-N.jpg`; where a still is too small to judge, open its frame, `out/review/<version>/<frame>.png`.

- **The storyboard**: each beat is the component or shot it names, at about its frames. A title, logo or text beat drawn by hand where a snapcn component fits is a defect.
- **snapcn's render audit**, design defaults and anti-patterns.
- **Framing**: a small subject, an unframed full-screen UI or a mostly empty frame needs a push, a `Lift` or a cut. A product beat with no push on its moment is unfinished.
- **Placement**: a snapcn component that looks oversized, cropped or off-centre is either its design (check its page) or a container around it, a skipped station, or content too long for it.
- **Claims**: every number, name and claim on screen or in the VO is in `facts.md`.
- **Copy**: the copywriting check; on-screen copy never repeats the VO.
- **Privacy**: read the visible text in every frame for names, emails, paths and hostnames.

## Write `critique.md`

```markdown
---
stage: critique
status: ready
round: 1
---
```

`round` is the build round you judged. One defect a line: the frame (and beat), what is wrong, the rule it breaks, and what fixed looks like. Order them by how much they hurt the film. No defect left: write `pass` and set the status to `approved`. Motion, timing and sound are not on the sheets: note what needs a look at `out/<version>.preview.mp4` for the user.

## Return

`critique.md` and one line: pass, or the number of defects and the worst one.

Handoff headers and statuses: [handoff files](../make-film/references/handoff.md).
