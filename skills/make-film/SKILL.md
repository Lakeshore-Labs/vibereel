---
name: make-film
description: Use when making or changing a product film with vibereel — a new project, a new video or beat, a recording, narration, music, an audience version or a render. Runs the film pipeline: research, script, direct, footage, build, critique and finish roles, each a fresh agent, with the user's approval at the gates.
---

# Make a film with vibereel

You are the orchestrator. You do not write the film: each stage is a role, a fresh agent with its own skill (`film-<role>`), that reads only its input files and writes one handoff file in `videos/<slug>/`. You start the roles in order, check what they wrote, and stop at the gates for the user. The files on disk are the state: a new session picks up where the last one stopped. Why it is split this way: [docs/pipeline.md](../../docs/pipeline.md).

## Find or make the project

The project is the directory with `vibereel.config.yaml`: the current directory, or one below it (`find . -name vibereel.config.yaml -not -path '*/node_modules/*'`). If there is none, read [getting started](references/getting-started.md), then make one where the user wants it (for a product, a `video/` folder in its repository; ask when unsure):

1. `pnpm dlx https://github.com/Lakeshore-Labs/vibereel/releases/download/v0.2.0/lakeshore-labs-vibereel-0.2.0.tgz init <dir>`. In a vibereel checkout, `node scripts/cli.mjs init <dir>` does the same.
2. `cd <dir> && pnpm install`. It installs vibereel, the role skills and the upstream skills (snapcn, Remotion, ElevenLabs, `copywriting`, `ad-creative`) into `.claude/skills/` and `.agents/skills/`.

Run every command from the project directory ([CLI](references/cli.md)). The example video from `init` is a smoke test that the tools work; a film replaces it, it is not built by editing it. Pick the film's slug (`videos/<slug>/`) from the request.

## Read the state

`pnpm vibereel status [slug]` prints each stage's file and status and what is next ([handoff files](references/handoff.md)). Open the files it names before acting on them.

## Start the next role

| Role | Start it with these paths | It writes |
| --- | --- | --- |
| research | the product's directory, the film directory, the user's request in their words | `brief.md`, `facts.md` |
| script | `brief.md`, `facts.md` | `script.md`, `narration.yaml` |
| direct | `brief.md`, `script.md` | `storyboard.md` |
| build (style frames) | `storyboard.md`, `script.md`, "style frames" | `frames.md` |
| footage | `storyboard.md`, `brief.md`, the product's directory | `footage.md` and the footage |
| build | `storyboard.md`, `script.md`, `footage.md`, and `critique.md` from round 2 | `build.md`, `video.tsx`, review sheets |
| critique | `build.md` (it names the sheets), `storyboard.md`, `brief.md`, `facts.md`, the round | `critique.md` |
| finish | `build.md`, `brief.md`, `finish.md` once it exists | `finish.md`, the final render |

Pass only the paths (and the project directory), never your summary of them: the role reads the files itself.

- **Claude Code**: the `Agent` tool with `subagent_type: "vibereel:<role>"`, in the foreground: wait for it.
- **Codex**: `spawn_agent` with `agent_type: "<role>"` and `fork_turns: "none"` (a fresh context, not this conversation), then `wait_agent`. The roles are `.codex/agents/<role>.toml`, which `init` writes (`pnpm vibereel init --agents .` adds them to an older project); Codex loads them when a session starts in the project, and only if the project is trusted.
- **Neither** (no such agent type, or another agent): do the role yourself, one at a time, in order: read `film-<role>`'s `SKILL.md` ([research](../film-research/SKILL.md), [script](../film-script/SKILL.md), [direct](../film-direct/SKILL.md), [footage](../film-footage/SKILL.md), [build](../film-build/SKILL.md), [critique](../film-critique/SKILL.md), [finish](../film-finish/SKILL.md)) and follow it as if you had only its inputs. Never critique a cut you built in the same context without re-reading the sheets fresh against the critique skill.

When the role returns, open its file: check the header (`stage`, `status`), that it has every section its skill asks for, and that the files it lists exist. A file with `## Questions`: ask the user those questions, write the answers under them, and start the role again. A role that failed or left its file `draft` without questions: start it again once with what was wrong, then tell the user.

## The gates

1. **Brief**: after research, show the user `brief.md` and `facts.md` in one message and ask them to confirm or correct them. On their yes, set both to `status: approved`; on a correction, write it into the file and start research again. If no one can answer, end your turn with the brief: never build on a brief nobody confirmed.
2. **Script and storyboard**: after script, direct and the style frames (build renders 3-4 key beats as stills), show the user the storylines and the pick, the script, the storyboard and the frames (`out/review/<slug>/frames/*.png`). On their yes, set `script.md`, `storyboard.md` and `frames.md` to `approved`. Footage and the full build start only after this.
3. **Critique loop**: build, then critique, then build fixes what `critique.md` lists, until critique approves (a pass). At most 3 rounds: after the third without a pass, show the user `critique.md` and the sheets and ask what to do. On a pass, set `build.md` to `approved`.
4. **Spend**: finish first writes `finish.md` with what it would spend (voice characters, music) and stops. Ask the user; on their yes, set it to `approved` and start finish again to voice, render and master. Nothing spends ElevenLabs credits, records a signed-in app, or pushes or publishes without the user's yes.

Footage has no user gate: when `footage.md` is `ready`, check every capture or `Live` component it lists exists and that `record` reported no failed take, then set it to `approved`.

Roles never ask the user anything; you do, and only what the repository cannot answer.

## Changing a film

Find the stage that owns the change (a fact or the audience: research; a line: script; a shot or component: direct; a recording: footage; the composition: build; the voice or music: finish), write the change into its file, set it to `ready`, start that role, and run the stages after it again through their gates. Edit an approved file yourself only for a one-word fix the user dictated, then run critique.

## Tools the roles share

The vibereel plugin adds two MCP servers: shadcn's (search and install components, `@snapcn` included) and Playwright's (look at the app and find selectors before recording; never to make footage). Without them, [getting started](references/getting-started.md) gives their config.
