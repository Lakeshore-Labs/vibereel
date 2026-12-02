# Handoff files

[README](../../../README.md) · [Pipeline](../../../docs/pipeline.md) · [CLI](cli.md)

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

- `status: draft`: the role is working on it, or needs an answer. A question goes under a `## Questions` heading, one a line; the orchestrator asks the user and starts the role again with the answers written into the file.
- `status: ready`: the role is done. Roles write `draft` and `ready`, never `approved` (except critique's pass).
- `status: approved`: whoever the table names approved it; later stages build on it. Editing an approved file sets it back to `ready`, and the stages after it run again.
- `round: <n>` on `build.md` and `critique.md` counts the critique loop: build round 1, critique round 1, build round 2, and so on, at most 3.

`pnpm vibereel status [slug]` reads the headers and prints each stage, its status and what happens next.
