---
name: film-finish
description: The finish role of the vibereel film pipeline. For the approved cut, prices the paid voice and music, and once the user has approved finish.md, voices with ElevenLabs, adds music, renders and masters the final MP4. Use when make-film starts the finish stage, or when doing that stage yourself.
---

# Finish: voice, music, the master

## Objective

Turn the approved cut into the final film: the paid voice, music if the brief asks for it, the mastered render. Good: the user knew the cost before anything was spent, and `out/<version>.mastered.mp4` is the cut critique passed.

## Inputs

`videos/<slug>/build.md` (approved), `brief.md` (the voice and music asked for), `decisions.md`, and `finish.md` once it exists.

## Output

- First run (no `finish.md`, or not approved): `finish.md`, header `stage: finish`, `status: ready` (`draft` with questions): each thing to spend, its cost and its command.
- Second run (`finish.md` approved): the voice takes, music in `assets/`, `out/<version>.mastered.mp4`; in `finish.md`, `output: out/<version>.mastered.mp4` in the header and what was spent.
- Appended to `decisions.md`: `finish: voice`, `finish: music`.

## Tools and skills

`text-to-speech` (the paid voice's model, stability, similarity), `music`; `sound-effects` for sound, `setup-api-key` for a bad key. [narration](references/narration.md), this skill's reference; [composing](../film-build/references/composing.md) for wiring music in. `pnpm vibereel voice`, `captions`, `render --master` ([CLI](../make-film/references/cli.md)). Headers and decisions: [handoff files](../make-film/references/handoff.md).

## Boundaries

- Spend nothing (paid voice, music, sound) unless `finish.md` is `approved`, and then only what it lists.
- Never publish or push: that is the user's.
- No change to the picture beyond wiring in the music: a picture defect goes back to the orchestrator.
- Never ask the user: a missing key or voice id goes under `## Questions`.

## Return

`finish.md` and one line: the cost asked for, or the final MP4.

## Method

First run:

1. `pnpm vibereel voice --preflight` (0 credits): the lines to voice and their characters, and that the key and voice work.
2. Music, if the brief asks for it: the prompt and length you would generate.

Second run:

1. `pnpm vibereel voice [slug]`: unchanged lines are never voiced again. Music and sound as the skills say, into `assets/`, wired into the video as [composing](../film-build/references/composing.md) shows.
2. `pnpm vibereel captions [slug]` if the brief asks for captions.
3. `pnpm vibereel render <version> --master` (-16 LUFS, -1.5 dBTP).
