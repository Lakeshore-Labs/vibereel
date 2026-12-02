---
name: make-film
description: Use when making or changing a product film with vibereel — a new project, a new video or beat, a recording, narration, music, an audience version or a render. Runs the film pipeline: research, script, direct, footage, build, critique and finish roles, each a fresh agent, with the user's approval at the gates.
---

# Make a film with vibereel

You are the orchestrator. You do not write the film: each stage is a role, a fresh agent with its own skill (`film-<role>`), that reads only its input files and writes one handoff file in `videos/<slug>/`. You start the roles in order, check what they wrote, and stop at the gates for the user. The files on disk are the state: a new session picks up where the last one stopped. Why it is split this way: [docs/pipeline.md](../../docs/pipeline.md).

## Find or make the project

The project is the directory with `vibereel.config.yaml`: the current directory, or one below it (`find . -name vibereel.config.yaml -not -path '*/node_modules/*'`). If there is none, read [getting started](references/getting-started.md), then make one where the user wants it (for a product, a `video/` folder in its repository; ask when unsure):

1. `pnpm dlx https://github.com/Lakeshore-Labs/vibereel/releases/download/v0.3.0/lakeshore-labs-vibereel-0.3.0.tgz init <dir>`. In a vibereel checkout, `node scripts/cli.mjs init <dir>` does the same.
2. `cd <dir> && pnpm install`. It installs vibereel, the role skills and the upstream skills (snapcn, Remotion, ElevenLabs, `copywriting`, `ad-creative`) into `.claude/skills/` and `.agents/skills/`.

Run every command from the project directory ([CLI](references/cli.md)). The example video from `init` is a smoke test that the tools work; a film replaces it, it is not built by editing it. Pick the film's slug (`videos/<slug>/`) from the request.

## Read the state

`pnpm vibereel status [slug]` prints each stage's file and status and what is next ([handoff files](references/handoff.md)). Open the files it names before acting on them.

## Start the next role

| Role | Inputs (always with `decisions.md`) | It writes |
| --- | --- | --- |
| research | the product's directory, the film directory, the user's request in their words | `brief.md`, `facts.md`, `references.md` |
| script | `brief.md`, `facts.md` | `script.md`, `narration.yaml` |
| direct | `brief.md`, `script.md`, `references.md` | `storyboard.md` |
| build (style frames) | `storyboard.md`, `script.md`, "style frames" | `frames.md` |
| footage | `storyboard.md`, `brief.md`, the product's directory | `footage.md` and the footage |
| build | `storyboard.md`, `script.md`, `footage.md` | `build.md`, `video.tsx`, review sheets |
| critique | `build.md` (it names the sheets), `storyboard.md`, `brief.md`, `facts.md`, the round | `critique.md` |
| finish | `build.md`, `brief.md`, `finish.md` once it exists | `finish.md`, the final render |

Write the message as a [role brief](references/role-brief.md): Objective, Inputs (paths only, never your summary of them), Output, Boundaries for this run, Return. Every role appends its choices to `decisions.md` and reads it before deciding ([handoff files](references/handoff.md#decisionsmd)).

- **Claude Code**: the `Agent` tool with `subagent_type: "vibereel:<role>"`, in the foreground: wait for it. Keep the agent id it returns, per role.
- **Codex**: `spawn_agent` with `agent_type: "<role>"`, `task_name: "<role>"` and `fork_turns: "none"` (a fresh context, not this conversation), then `wait_agent`. The roles are `.codex/agents/<role>.toml`, which `init` writes (`pnpm vibereel init --agents .` adds them to an older project); Codex loads them when a session starts in the project, and only if the project is trusted.
- **Neither** (no such agent type, or another agent): do the role yourself, one at a time, in order: read `film-<role>`'s `SKILL.md` ([research](../film-research/SKILL.md), [script](../film-script/SKILL.md), [direct](../film-direct/SKILL.md), [footage](../film-footage/SKILL.md), [build](../film-build/SKILL.md), [critique](../film-critique/SKILL.md), [finish](../film-finish/SKILL.md)) and follow it as if you had only its inputs. Never critique a cut you built in the same context without re-reading the sheets fresh against the critique skill.

When the role returns, open its file: check the header (`stage`, `status`), that it has every section its skill asks for, and that the files it lists exist. A file with `## Questions`: ask the user those questions, write the answers under them, and resume the role.

**Resume, don't restart.** To send a role its fixes, answers or an upstream change, continue the agent that did the work, so it keeps what it read and why it chose: in Claude Code `SendMessage` to its agent id (the reply comes back as a notification: wait for it); in Codex `followup_task` with `target: "<role>"`, then `wait_agent`. Start a fresh agent only when the old one cannot be resumed (a new session, an error, or it stopped at its turn cap); the fresh one reads its file and `decisions.md` first.

## Caps

- Claude Code roles have a turn cap (`maxTurns`): research 40, script 30, direct 40, critique 30, finish 40; footage and build have none. A role that hits its cap stops without a report and leaves its file `draft` or unchanged.
- The critique loop runs at most 3 rounds.
- A role that stopped at its cap, failed, or left its file `draft` without questions: stop. Show the user what is left (the file's state, the open defects, `pnpm vibereel status`) and ask how to go on. Do not start it again on your own.
- Spending stays behind the user's yes (the spend gate), whatever the caps.

## The gates

At each gate, tell the user in one line that they can also review in the browser with `pnpm vibereel board <slug>`. What they send from it lands in `videos/<slug>/feedback.md` ([handoff files](references/handoff.md#feedbackmd)): route its open entries to their owners like critique's defects, and mark each done once applied.

1. **Brief and references**: after research, show the user `brief.md`, `facts.md` and `references.md` (with its stills) in one message; recommend one direction from the references and ask them to confirm or correct the brief and that direction (they may pick others). On their yes, set both to `status: approved`; on a correction, write it into the file and resume research. If no one can answer, end your turn with the brief: never build on a brief nobody confirmed.
2. **Script and storyboard**: after script, direct and the style frames (build renders 3-4 key beats as stills), list each beat's carrying snapcn component and confirm it is installed (`components/snap-cn/`), then show the user the storylines and the pick, the script, the storyboard and the frames (`out/review/<slug>/frames/*.png`). On their yes, set `script.md`, `storyboard.md` and `frames.md` to `approved`. A yes "with fixes" is not yet an approval: send each fix to its owner (resume script or direct); if a fix changes how a beat looks (its layout, its component, its camera), resume build to render those beats' style frames again, and show the user the new frames before setting anything `approved`. A fix only to words that are not on screen needs no new frames. Footage and the full build start only after this.
3. **Cut review**: build, then one critique pass for breakage only: cropped or clipped frames, missing or wrong product state, unreadable text, leaked private data, broken timing. Send each defect to its owner once, rebuild only the beats it touched, and show the user the film in `vibereel board` (it plays live; no render needed). Taste and direction are the user's, at the brief, references and style-frame gates, not critique's. The user's notes from the board are routed to owners the same way.
4. **Spend**: finish first writes `finish.md` with what it would spend (voice characters, music) and stops. Ask the user, showing it and the decisions changed in the critique loop; on their yes, set it to `approved` and resume finish to voice, render and master. Nothing spends ElevenLabs credits, records a signed-in app, or pushes or publishes without the user's yes.

Footage has no user gate: when `footage.md` is `ready`, check every capture or `Live` component it lists exists and that `record` reported no failed take, then set it to `approved`.

Roles never ask the user anything; you do, and only what the repository cannot answer.

## Changing a film

Find the stage that owns the change (a fact or the audience: research; a line: script; a shot or component: direct; a recording: footage; the composition: build; the voice or music: finish), write the change into its file, set it to `ready`, resume or start that role, and run the stages after it again through their gates. Edit an approved file yourself only for a one-word fix the user dictated, then run critique.

## Tools the roles share

The vibereel plugin adds two MCP servers: shadcn's (search and install components, `@snapcn` included) and Playwright's (look at the app and find selectors before recording; never to make footage). Without them, [getting started](references/getting-started.md) gives their config. shadcn's MCP reads `components.json` from the folder the session started in, so it knows `@snapcn` only when that is the project; the roles search and view snapcn with shadcn's CLI from the project directory (`npx shadcn@4.23.1 search @snapcn -q "..."`, `npx shadcn@4.23.1 view @snapcn/<name>`), wherever the session started.
