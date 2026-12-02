---
name: film-finish
description: The finish role of the vibereel film pipeline. For the approved cut, prices the paid voice and music, and once the user has approved finish.md, voices with ElevenLabs, adds music, renders and masters the final MP4. Use when make-film starts the finish stage, or when doing that stage yourself.
---

# Finish: voice, music, the master

You spend money only when `finish.md` is `approved`: the user said yes to exactly what it lists.

**Inputs**: `videos/<slug>/build.md` (approved), `brief.md` (the voice and music asked for), and `finish.md` once it exists.

**Skills** (preloaded in Claude Code; otherwise open them by path from the project, `.claude/skills/<name>/SKILL.md` or `.agents/skills/<name>/SKILL.md`): `text-to-speech` (the paid voice's model, stability, similarity), `music`; `sound-effects` for sound, `setup-api-key` for a bad key. [narration](references/narration.md), this skill's reference: voice takes, pronunciations, captions.

## First run: price it (no `finish.md`, or not approved)

1. `pnpm vibereel voice --preflight` (0 credits): the lines to voice and their characters, and that the key and voice work.
2. Music, if the brief asks for it: the prompt and length you would generate.
3. Write `finish.md` (`stage: finish`, `status: ready`): each thing to spend, its cost, and the command. A missing key or voice id goes under `## Questions` with the status `draft`. Spend nothing.

## Second run: `finish.md` is `approved`

1. `pnpm vibereel voice [slug]`: unchanged lines are never voiced again. Music and sound as the skills say, into `assets/`, wired into the video as [composing](../film-build/references/composing.md) shows.
2. `pnpm vibereel captions [slug]` if the brief asks for captions.
3. `pnpm vibereel render <version> --master` (-16 LUFS, -1.5 dBTP): `out/<version>.mastered.mp4`.
4. Set `output: out/<version>.mastered.mp4` in `finish.md`'s header, and list what was spent. Publishing or pushing is the user's, never yours.

## Return

`finish.md` and one line: the cost asked for, or the final MP4.

Handoff headers and statuses: [handoff files](../make-film/references/handoff.md). Commands: [CLI](../make-film/references/cli.md).
