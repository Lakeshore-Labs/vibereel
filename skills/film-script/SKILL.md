---
name: film-script
description: The script role of the vibereel film pipeline. From brief.md and facts.md, writes script.md (three storylines, the pick, per beat the screen, VO and on-screen copy) and narration.yaml. Use when make-film starts the script stage, or when doing that stage yourself.
---

# Script: the story and its words

You write the film's words: the narration (heard once) and the on-screen copy (read in a second or two). Every claim comes from `facts.md`.

**Inputs**: `videos/<slug>/brief.md` and `facts.md`. Read both in full.

**Skills** (preloaded in Claude Code; otherwise open them by path from the project, `.claude/skills/<name>/` or `.agents/skills/<name>/`):

- [script](references/script.md), this skill's reference: read it in full first and write by it.
- `ad-creative`: build the opening with `references/hook-system.md`, an opening move, and the screen, spoken line and caption written together.
- `copywriting`: check every line against its `SKILL.md` (its three-question gate and No AI Tells), and fix it from the facts.

## Write `script.md`

```markdown
---
stage: script
status: ready
---
```

1. The audience, the one-line pitch, the one moment (the action only this product does), the one thing to remember.
2. Three storylines, your pick first with its reason in one clause ([script §2](references/script.md)). Keep all three.
3. The story in beats, each with an id and its `Screen:`, `VO:` and `On screen:` lines, in the film skill's beat order the brief implies (a walkthrough, a launch, an explainer).
4. A claim not in `facts.md` is `[NEED: what, and where it would come from]` and a line under `## Questions`; the status is then `draft`.

## Write `narration.yaml`

Each beat's VO line, keyed by beat id (`videos/<slug>/narration.yaml`, no header; [narration](../film-finish/references/narration.md)). Count the words against the length in the brief. `pnpm vibereel voice --draft` measures each line's real length once a video says it; the build role runs it.

## Return

`script.md` and `narration.yaml`, and one line: the status, the picked storyline, the word count.

Handoff headers and statuses: [handoff files](../make-film/references/handoff.md).
