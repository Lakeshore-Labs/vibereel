# Handoff files

[README](../../../README.md) · [Pipeline](../../../docs/pipeline.md) · [Role brief](role-brief.md) · [CLI](cli.md)

A film's state is its handoff files in `videos/<slug>/`. Each role writes one (two for research), and the next role reads it. Each starts with a header:

```yaml
---
stage: script
status: draft
---
```

| Stage | File | Written by | Approved by |
| --- | --- | --- | --- |
| `research` | `brief.md`, `facts.md` | research | the user (the brief gate) |
| `script` | `script.md` (and `narration.yaml`, no header) | script | the user (the script and storyboard gate) |
| `direct` | `storyboard.md` | direct | the user (same gate) |
| `frames` | `frames.md`: the style frames | build | the user (same gate) |
| `footage` | `footage.md` | footage | the orchestrator, after checking each capture or `Live` component exists |
| `build` | `build.md` | build | the orchestrator, when critique passes it |
| `critique` | `critique.md` | critique | critique itself: `approved` is a pass |
| `finish` | `finish.md` | finish | the user (the spend gate); `output:` names the final MP4 |

- `status: draft`: the role is working on it, or needs an answer. A question goes under a `## Questions` heading, one a line; the orchestrator asks the user and resumes the role with the answers written into the file.
- `status: ready`: the role is done. Roles write `draft` and `ready`, never `approved` (except critique's pass).
- `status: approved`: whoever the table names approved it; later stages build on it. Editing an approved file outside the critique loop sets it back to `ready`, and the stages after it run again. A fix inside the loop keeps it `approved`: the change is a decision entry the user sees at the spend gate.
- `round: <n>` on `build.md` and `critique.md` counts the critique loop: build round 1, critique round 1, the fixes and build round 2, and so on, at most 3.

## Defects in `critique.md`

Under `## Defects`, one row per defect, worst first, each owned by the role whose file or work it is in:

```markdown
| Frame | Owner | Defect | Rule | Fix |
| --- | --- | --- | --- | --- |
| 412 | script | "Introducing Acme" opens the film | script §3: never open on the name | open on the red number |
| 655 | direct | a headline drawn beside the card | snapcn: no own layout around footage | `screen-recording` with a `word-captions` label |
| 980 | build | the terminal is cropped at the right | composing: no container around a component | remove the wrapper `div` |
```

| Owner | Owns |
| --- | --- |
| `script` | copy, claims, narration |
| `direct` | layout, component choice, the camera plan |
| `footage` | a bad take, missing or wrong data, privacy in the footage |
| `build` | carrying out the storyboard, timing, placement |

The orchestrator sends each owner its rows, upstream first, then runs again the roles downstream of a change (script, then direct, then footage, then build), then critique.

## `feedback.md`

What the user sends from `vibereel board`: one entry per edit or note, appended, under the header `stage: feedback`, `status: open`. Each entry names its target (a brief section or table cell; a beat's voice-over, on-screen line, shot, style frame, take or cut, with the frame and still), the change (`Change: "X" to "Y"`) or the note, and its owner:

```markdown
## 4. beat connect, cut, frame 359 (out/review/databox/359.png)

- Owner: build
- Note: the caption covers the Connect button
- Author: user
- Status: open
- At: 2026-12-02T16:28:40.266Z
```

The owner is the role whose file it is: research (the brief), script (voice-over, on-screen line), direct (shot, style frame), footage (take), build (cut). The orchestrator sends open entries to their owners like critique's defects, upstream first; an applied entry becomes `Status: done`, and when none is open the header's `status` becomes `done`. A change to an approved file goes through its gate again. The board never edits a role's file.

## `decisions.md`

Every choice a role makes, appended, never edited: what was decided, what else was considered and why. A role reads it before deciding, so a resumed or fresh agent does not reopen a settled choice without a reason, and critique knows what was deliberate. A revised decision is a new entry with the same subject; the latest wins.

```markdown
## script: storyline
- Options: The red number; Before and after; One file's journey
- Choice: The red number
- Why: a stranger follows one number from the hook to the payoff

## direct: product beat camera
- Options: auto camera on the clicks; a push onto the result table
- Choice: a push onto the result table at 3.2 s
- Why: the clicks are small; the table is the one moment
```

The heading is `## <stage>: <subject>`, with the stage one of the roles (`research`, `script`, `direct`, `footage`, `build`, `critique`, `finish`), then the `Options`, `Choice` and `Why` lines.

`pnpm vibereel status [slug]` reads the headers and prints each stage, its status, what happens next, the open defects by owner and the latest decision on each subject.
