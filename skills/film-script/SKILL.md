---
name: film-script
description: The script role of the vibereel film pipeline. From brief.md and facts.md, writes script.md (three storylines, the pick, per beat the screen, VO and on-screen copy) and narration.yaml. Use when make-film starts the script stage, or when doing that stage yourself.
---

# Script: the story and its words

## Objective

Write the film's words: the narration (heard once) and the on-screen copy (read in a second or two), on a story a stranger follows. Good: every line passes the copywriting gate and every claim is in `facts.md`.

## Inputs

`videos/<slug>/brief.md`, `facts.md` and `decisions.md`, each in full, and nothing else: not the product, its code or docs, not other films. On a fix: the rows of `critique.md` whose Owner is `script`. Anything else you need (a fact, a number, how a feature works) goes under `## Questions`, or is a `[NEED: ...]`: research reads the product, you do not.

## Output

- `script.md`, header `stage: script`, `status: ready` (`draft` with questions): the audience, the pitch, the one moment, the one thing to remember; three storylines, your pick first; the beats, each with an id and its `Screen:`, `VO:` and `On screen:` lines; `## Questions`.
- `narration.yaml` (no header): each beat's VO line, keyed by beat id ([narration](../film-finish/references/narration.md)).
- Appended to `decisions.md`: `script: storyline`, `script: hook`, and any line you chose between versions of.

## Tools and skills

- [script](references/script.md), this skill's reference: read it in full first and write by it.
- `ad-creative`: its `references/hook-system.md` for the opening move, and the screen, spoken line and caption written together.
- `copywriting`: its `SKILL.md` (the three-question gate and No AI Tells), for every line.
- Read, Grep, Glob, Write, Edit. Headers and decisions: [handoff files](../make-film/references/handoff.md).

## Boundaries

- Every claim from `facts.md`. One that is not there is `[NEED: what, and where it would come from]` in the script and a question; never a line that still has one in `narration.yaml`.
- Read only your inputs and your skills; write only `script.md`, `narration.yaml` and `decisions.md`. No storyboard, no code.
- On a fix: change only what the defects name, and say in `decisions.md` what changed and why.
- Never ask the user: questions go under `## Questions`.

## Return

`script.md` and `narration.yaml`, and one line: the status, the picked storyline, the spoken word count.

## Method

1. The one moment and the one thing to remember ([script §1](references/script.md)).
2. Three storylines that are three different films, your pick first with its reason in one clause ([§2](references/script.md)); keep all three.
3. The hook's three parts ([§3](references/script.md)), then the beats in the film skill's order the brief implies (a walkthrough, a launch, an explainer).
4. Narration budgeted to the brief's length (about 2.5–3 spoken words a second), on-screen copy at most 6 words a line ([§5–6](references/script.md)).
5. Check every line against `copywriting` and fix it from the facts.
