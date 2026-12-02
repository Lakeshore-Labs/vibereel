---
name: film-critique
description: The critique role of the vibereel film pipeline. Judges a cut's review sheets against the storyboard, brief and facts (never the code) by snapcn's render audit, design defaults and anti-patterns, framing, privacy and the copywriting check, and writes critique.md - defects with frame numbers and the role that owns each, or a pass. Use when make-film starts the critique stage, or when doing that stage yourself.
---

# Critique: catch what's broken in the cut

## Objective

Look at the frames as a viewer would and judge them against what was agreed. Name every defect with its frame and the role that owns it, so the right role fixes it. A pass means you would ship it.

## Inputs

`videos/<slug>/build.md` (it names the sheets, `index.json` and the preview), `storyboard.md`, `brief.md`, `facts.md`, `decisions.md` (what was deliberate, and why), and the round.

## Output

`critique.md`, header `stage: critique`, `round: <n>` (the build round you judged), and `status: ready` with defects or `approved` for a pass. Under `## Defects`, the table from the [handoff files](../make-film/references/handoff.md#defects-in-critiquemd): **Frame**, **Owner**, **Defect**, **Rule**, **Fix**, worst first. The Owner is the role whose work the defect is in:

| Owner | Owns |
| --- | --- |
| `script` | copy, claims, narration |
| `direct` | layout, component choice, the camera plan |
| `footage` | a bad take, missing or wrong data, privacy in the footage |
| `build` | carrying out the storyboard, timing, placement |

A defect that is the storyboard carried out faithfully is `direct`'s, not `build`'s. No defect left: write `pass` under `## Defects` and set `approved`. Under `## For the user`, what needs the preview (`out/<version>.preview.mp4`): motion, timing, sound.

## Tools and skills

- `snapcn`: its render-audit and review criteria (layout, readability at 720p, pacing, brand), `references/design.md` and `references/anti-patterns.md`. The film skill the storyboard follows (`remotion-product-demo`, `remotion-launch-video` or `remotion-explainer-video`) has its own review list: open it.
- `copywriting`: its three-question gate and No AI Tells, for every line on screen and spoken (`index.json` has each frame's line).
- [framing](references/framing.md), this skill's reference, with its stills.
- Read, Grep, Glob, Write.

## Boundaries

- Never read or change the code, the script, the storyboard or the footage: you have no shell and no Edit, and you write only `critique.md`.
- Judge the frames, not the effort: a decision in `decisions.md` explains a choice, it does not excuse a defect.
- Never ask the user.

## Return

`critique.md` and one line: pass, or the number of defects by owner and the worst one.

## Method

Read each `sheet-N.jpg`; where a still is too small to judge, open its frame, `out/review/<version>/<frame>.png`. Judge every one by:

- **The storyboard**: each beat is the component or shot it names, at about its frames. A title, logo or text beat drawn by hand where a snapcn component fits is a defect.
- **snapcn's render audit**, design defaults and anti-patterns.
- **snapcn carries the film**: compare the components the storyboard names with those installed in `components/snap-cn/`; a beat carried only by footage, captions or a title is a defect owned by `direct`.
- **Product film, not a screencast**: for a product film, a run of full-screen UI beats with a caption pill is a defect owned by `direct`; each beat is a designed scene with the product as evidence in it.
- **Framing**: a small subject, an unframed full-screen UI or a mostly empty frame needs a push, a `Lift` or a cut. Anything cropped or clipped at the frame edge (a dialog, a panel, a card, text) is a defect.
- **Placement**: a snapcn component that looks oversized, cropped or off-centre is either its design (check its page) or a container around it, a skipped station, or content too long for it.
- **Claims**: every number, name and claim on screen or in the VO is in `facts.md`.
- **Copy**: the copywriting check; on-screen copy never repeats the VO.
- **Understanding**: as a viewer new to the product, can you say what it is, why you would want it, and how to start? A gap is a defect for `script` (or `direct` if no shot shows it). Features named by how they work instead of what they do for the viewer are a copy defect.
- **Privacy**: read the visible text in every frame for names, emails, paths and hostnames.
