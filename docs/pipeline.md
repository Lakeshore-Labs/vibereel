# The film pipeline: roles, handoff files and gates

## Why split the work

A single agent making a film has to hold the product's code, the brief, the copy skills (`copywriting`, the hook system, the script reference), snapcn's skills and component docs, Remotion's rules, the footage and the build at once. In every test run it ran out of attention for the reading: it skimmed snapcn and the copy guidance, designed its own layouts, and approved its own frames. Studios split this work for the same reason: each role works in a small context, with its own expertise, and hands the next role a document, not its whole head. The maker never signs off their own work.

## Roles

Each role is a fresh agent. It reads only its input files, loads only its skills, writes one handoff file, and returns the file's path and a one-line status.

| Role | Reads | Skills it loads | Writes |
| --- | --- | --- | --- |
| **research** | the product: README, docs, UI code, tests and fixtures | `film-research` | `brief.md` (audience, pitch, length, must-show, look, how the product will appear: `Live`, replay or live recording) and `facts.md` (every claim the film may make, with its source) |
| **script** | `brief.md`, `facts.md` | `film-script`, `copywriting`, `ad-creative` | `script.md` (storylines considered, the chosen one, per beat: VO, on-screen copy) and `narration.yaml` |
| **direct** | `brief.md`, `script.md` | `film-direct`, `snapcn`, `remotion-product-demo`, and the matching film skill read by path (`remotion-launch-video` or `remotion-explainer-video`) | `storyboard.md` (per beat: snapcn component or product footage in a snapcn scene, frames, camera, what was searched) |
| **footage** | `storyboard.md` (product beats), `brief.md`, the product | `film-footage` (recording, `Live`) | `recordings/*.yaml` and captures, or `Live` components and their fakes; `footage.md` listing them |
| **build** | `storyboard.md`, `script.md`, `footage.md` (and `critique.md` from round 2) | `film-build`, `remotion-best-practices`, `snapcn`, the docs of the snapcn components the storyboard names | first `frames.md` (the style frames), then `videos/<slug>/video.tsx`, draft voice, `review` sheets and `build.md` |
| **critique** | `build.md` and the review sheets it names, `storyboard.md`, `brief.md`, `facts.md` (never the code) | `film-critique`, `snapcn`, `copywriting` (snapcn's render audit, design defaults and anti-patterns, framing, privacy, the copywriting check) | `critique.md`: defects with frame numbers, or `pass` |
| **finish** | `build.md` (approved), `brief.md` | `film-finish`, ElevenLabs' `text-to-speech` and `music` | `finish.md` (the cost, for the spend gate), then paid voice, music, `render --master`, the final MP4 |

## Handoff files are the pipeline's state

All handoff files live in `videos/<slug>/` with a small header:

```yaml
---
stage: script
status: draft | ready | approved
---
```

Every stage has a file with a header, so the state is complete on disk: `brief.md` and `facts.md` (research), `script.md`, `storyboard.md`, `frames.md` (the style frames), `footage.md`, `build.md`, `critique.md` and `finish.md`. `round` counts the critique loop on `build.md` and `critique.md`; `output` on `finish.md` names the final MP4. Roles write `draft` and `ready`; whoever the gate names sets `approved` (the user through the orchestrator; critique for its own pass). The table is in `skills/make-film/references/handoff.md`.

The state of a film is what is on disk, as with make or dbt: a new session, a different agent or a person picks up at the first file that is not `approved`. You read and edit exactly what the next role will see. `vibereel status [slug]` prints each stage and what waits for approval.

## The orchestrator and the gates

`make-film` becomes a short orchestrator. It reads the state, starts the next role with only that role's input paths, checks the file the role wrote, and stops at the gates:

1. **Brief gate**: after research. The user confirms or corrects `brief.md` and `facts.md`.
2. **Script and storyboard gate**: after script, direct and the style frames, which come before footage (stills of the title, the one moment and the close cost less than a recording). The user approves all three: the build role renders the 3-4 key beats the storyboard names with `review --frame` before the full build, so the look is approved on stills, the cheap point.
3. **Critique loop**: build, then critique, then build fixes the listed defects, until critique writes `pass` (at most 3 rounds, then the orchestrator shows the user what is left).
4. **Spend gate**: finish never spends ElevenLabs credits or publishes without the user's yes.

Roles never ask the user anything (neither host lets a subagent do it): a role that needs an answer writes the question into its file with `status: draft`, and the orchestrator asks.

## How each host runs it

The role's instructions live in one place: its skill (`skills/film-<role>/SKILL.md`), plain markdown both hosts read. The per-host agent definitions are thin wrappers around it.

- **Claude Code**: the plugin ships `agents/<role>.md` (`vibereel:<role>`). Frontmatter `skills:` preloads the role's skill and its upstream skills (full content injected at start), `tools` limits what it can do (critique and research: no Edit or Bash; script and direct: no Bash; an MCP server's tools by its prefix, `mcp__plugin_vibereel_shadcn`), `model` per role. The orchestrator starts them with the `Agent` tool and waits for each. MCP servers come from the plugin's `.mcp.json` (a plugin agent cannot declare its own).
- **Codex**: native subagents (`spawn_agent` with `agent_type` and `fork_turns: "none"`, then `wait_agent`). A plugin cannot ship Codex roles, so `vibereel init` writes `.codex/agents/<role>.toml` into the project (`vibereel init --agents` again for an existing one): `name`, `description`, `developer_instructions` ("use the $film-<role> skill"), `model_reasoning_effort`, and `[[skills.config]]` entries turning off, by name, every vibereel skill the role does not use. No `model`: the role runs on the user's model. Subagents inherit the parent's sandbox and approvals, so Codex cannot make critique read-only the way Claude Code's `tools` does.
- **Headless, later** (a web app, CI): the Claude Agent SDK loads the same plugin (`plugins: [{ type: 'local', path }]`) and its agents; the Codex SDK runs the same roles as threads. The role skills and handoff files are unchanged.

## Verified (Claude Code 2.1.334, Codex 0.172)

- **Claude Code**: a plugin agent's `skills:` preloads a project skill (`.claude/skills/<name>`, a symlink as `pnpm install` makes it) by bare name, and a plugin skill by bare name or as `<plugin>:<name>`; a namespaced name does not reach a project skill. A listed skill that is not installed is skipped without an error, so each role skill also names its upstream skills by path, for a session started outside the project. Tested with a scratch plugin and project, `claude -p --plugin-dir`, and agents asked to repeat codewords that only their skills' text held; then with this plugin installed from its marketplace in a project from `vibereel init`: critique had only `Read`, `Write`, `Grep`, `Glob`, `film-critique` and `snapcn` preloaded (`copywriting` was not installed and was skipped), on Opus; direct, with `tools: ... mcp__plugin_vibereel_shadcn`, had the seven shadcn MCP tools and called one. `disallowedTools: Bash` is not used: in this version it also took Grep and Glob away and left the Agent and Playwright tools in.
- **Codex**: a project's `.codex/agents/<role>.toml` is loaded only when the project is trusted (`projects."<path>".trust_level = "trusted"`); `-c` on the command line is not enough. Then `spawn_agent` takes `agent_type: "<role>"`, and `[[skills.config]]` with `enabled = false` (by `name`, or by `path` to its `SKILL.md`) removes those skills from the role's list while the parent keeps them. A skill that comes from a plugin is named `<plugin>:<name>` (`vibereel:film-build`) and is turned off only by that name, so each role file names both forms. It only turns skills off: skills the user installed elsewhere stay on. Without `fork_turns`, `spawn_agent` copies the parent's current turn into the child (with the parent's skill list); `fork_turns: "none"` gives the role a fresh context. With the `multi_agent_v2` feature on, `spawn_agent` has no `agent_type`; the default `multi_agent` has it.
- **Script and direct** run one after the other: the storyboard is built on the script's beats.

## Not doing

- No orchestration framework (LangGraph, CrewAI): they orchestrate raw model calls and would rebuild the file editing, shell, MCP servers, skills, plugin and the user's own login that the coding agent already has.
- No role per tool. Roles follow the expertise and context a person in that job holds.
