# The film pipeline: roles, handoff files and gates

## Why split the work

A single agent making a film has to hold the product's code, the brief, the copy skills (`copywriting`, the hook system, the script reference), snapcn's skills and component docs, Remotion's rules, the footage and the build at once. In every test run it ran out of attention for the reading: it skimmed snapcn and the copy guidance, designed its own layouts, and approved its own frames. Studios split this work for the same reason: each role works in a small context, with its own expertise, and hands the next role a document, not its whole head. The maker never signs off their own work.

## Roles

Each role is an agent of its own. It reads only its input files and `decisions.md`, loads only its skills, writes one handoff file, appends its choices to `decisions.md`, and returns the file's path and a one-line status. A role starts fresh; a role sent fixes is resumed with its own context.

Every role skill opens with the same brief, and the orchestrator's message to a role fills in the same sections: **Objective**, **Inputs** (paths), **Output** (file, header, format), **Tools and skills**, **Boundaries** (what it must not do), **Return** (path and a one-line status). A subagent given a vague task duplicates work, misses some and does not know when it is done; a fixed brief makes the task, the edges and the end explicit (`skills/make-film/references/role-brief.md`).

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

The state of a film is what is on disk, as with make or dbt: a new session, a different agent or a person picks up at the first file that is not `approved`. You read and edit exactly what the next role will see. `vibereel status [slug]` prints each stage, what waits for approval, the open defects by owner and the latest decision on each subject.

**`decisions.md`** is the film's decision log, beside the handoff files: each role appends an entry per choice (`## <stage>: <subject>`, then the options considered, the choice and why), and never edits one; a revised decision is a new entry with the same subject. Roles read it before deciding, so a resumed or fresh agent does not reopen a settled choice without a reason, critique knows what was deliberate, and the user sees at the spend gate what the critique loop changed.

## The orchestrator and the gates

`make-film` becomes a short orchestrator. It reads the state, starts the next role with only that role's input paths, checks the file the role wrote, and stops at the gates:

1. **Brief gate**: after research. The user confirms or corrects `brief.md` and `facts.md`.
2. **Script and storyboard gate**: after script, direct and the style frames, which come before footage (stills of the title, the one moment and the close cost less than a recording). The user approves all three: the build role renders the 3-4 key beats the storyboard names with `review --frame` before the full build, so the look is approved on stills, the cheap point.
3. **Critique loop**: build, then critique. Critique lists each defect with the role that owns it: `script` (copy, claims, narration), `direct` (layout, component choice, the camera plan), `footage` (a bad take, missing data, privacy in the footage) or `build` (carrying out the storyboard, timing, placement). The orchestrator sends each owner only its defects, upstream first, then the roles downstream of each change re-check against it (a script change goes to direct, then build; a storyboard change to footage if a product shot changed, then build), build runs again and critique judges again, until critique writes `pass`. At most 3 rounds, then the orchestrator shows the user what is left. A defect fixed where it was made does not come back the next round: patched in the build, a wrong claim or a bad layout would.
4. **Spend gate**: finish never spends ElevenLabs credits or publishes without the user's yes.

Roles never ask the user anything (neither host lets a subagent do it): a role that needs an answer writes the question into its file with `status: draft`, and the orchestrator asks.

**Fixes go back to the agent that did the work.** The orchestrator keeps each role's agent (its id in Claude Code, its task name in Codex) and resumes it with the defects, answers or upstream change, so it keeps what it read and why it chose. It starts a fresh agent only when the old one cannot be resumed (a new session, an error, or it hit its cap); the fresh one reads its file and `decisions.md` first.

**Caps.** The Claude Code roles that read and decide have a turn cap (`maxTurns`: research 40, script 30, direct 40, critique 30, finish 40); footage and build have none, since a take or a whole film has no fair bound; the critique loop's 3 rounds and the spend gate hold them. When a role hits its cap, fails, or the loop runs out, the orchestrator stops and shows the user what is left; it does not restart on its own. Spending stays behind the user's yes.

## How each host runs it

The role's instructions live in one place: its skill (`skills/film-<role>/SKILL.md`), plain markdown both hosts read. The per-host agent definitions are thin wrappers around it.

- **Claude Code**: the plugin ships `agents/<role>.md` (`vibereel:<role>`). Frontmatter `skills:` preloads the role's skill and its upstream skills (full content injected at start), `tools` limits what it can do (critique and research: no Edit or Bash; script: no Bash; direct has Bash for shadcn's `search` and `view` only; an MCP server's tools by its prefix, `mcp__plugin_vibereel_shadcn`), `model` per role. The orchestrator starts them with the `Agent` tool and waits for each, and resumes one with `SendMessage` to its agent id. The agents are in the plugin's default `agents/` folder; `plugin.json` lists none (a list there replaces the folder: only the listed agents load). MCP servers come from the plugin's `.mcp.json` (a plugin agent cannot declare its own).
- **Codex**: native subagents (`spawn_agent` with `agent_type`, `task_name` and `fork_turns: "none"`, then `wait_agent`; `followup_task` to the task name resumes one). Codex has no turn cap per role; the orchestrator's round cap and its stop on a failed role apply. A plugin cannot ship Codex roles, so `vibereel init` writes `.codex/agents/<role>.toml` into the project (`vibereel init --agents` again for an existing one): `name`, `description`, `developer_instructions` ("use the $film-<role> skill"), `model_reasoning_effort`, and `[[skills.config]]` entries turning off, by name, every vibereel skill the role does not use. No `model`: the role runs on the user's model. Subagents inherit the parent's sandbox and approvals, so Codex cannot make critique read-only the way Claude Code's `tools` does.
- **Headless, later** (a web app, CI): the Claude Agent SDK loads the same plugin (`plugins: [{ type: 'local', path }]`) and its agents; the Codex SDK runs the same roles as threads. The role skills and handoff files are unchanged.

## Verified (Claude Code 2.1.334, Codex 0.172)

- **Claude Code**: a plugin agent's `skills:` preloads a project skill (`.claude/skills/<name>`, a symlink as `pnpm install` makes it) by bare name, and a plugin skill by bare name or as `<plugin>:<name>`; a namespaced name does not reach a project skill. A listed skill that is not installed is skipped without an error, so each role skill also names its upstream skills by path, for a session started outside the project. Tested with a scratch plugin and project, `claude -p --plugin-dir`, and agents asked to repeat codewords that only their skills' text held; then with this plugin installed from its marketplace in a project from `vibereel init`: critique had only `Read`, `Write`, `Grep`, `Glob`, `film-critique` and `snapcn` preloaded (`copywriting` was not installed and was skipped), on Opus; direct, with `tools: ... mcp__plugin_vibereel_shadcn`, had the seven shadcn MCP tools and called one. `disallowedTools: Bash` is not used: in this version it also took Grep and Glob away and left the Agent and Playwright tools in.
- **Codex**: a project's `.codex/agents/<role>.toml` is loaded only when the project is trusted (`projects."<path>".trust_level = "trusted"`); `-c` on the command line is not enough. Then `spawn_agent` takes `agent_type: "<role>"`, and `[[skills.config]]` with `enabled = false` (by `name`, or by `path` to its `SKILL.md`) removes those skills from the role's list while the parent keeps them. A skill that comes from a plugin is named `<plugin>:<name>` (`vibereel:film-build`) and is turned off only by that name, so each role file names both forms. It only turns skills off: skills the user installed elsewhere stay on. Without `fork_turns`, `spawn_agent` copies the parent's current turn into the child (with the parent's skill list); `fork_turns: "none"` gives the role a fresh context. With the `multi_agent_v2` feature on, `spawn_agent` has no `agent_type`; the default `multi_agent` has it.
- **Resuming**: in Claude Code, `SendMessage` to the id the `Agent` tool returned continues the same agent with its context (it recalled a codeword from its first task); the reply arrives as a task notification. In Codex 0.172 the tools are `spawn_agent`, `wait_agent`, `send_message`, `followup_task`, `interrupt_agent` and `list_agents` (no `send_input`, `resume_agent` or `close_agent`): `followup_task` with the spawned agent's `task_name` runs a new turn of the same agent, which recalled its codeword; `send_message` only queues a message without a turn.
- **Caps**: an agent with `maxTurns: 2` given six reads stopped after two tool calls with no report, and could be resumed.
- **Agents folder**: with no `agents` field in `plugin.json`, every file in `agents/` loads; with `"agents": ["./agents/mem.md"]`, only that one did.
- **Script and direct** run one after the other: the storyboard is built on the script's beats.

## Prior art

- Anthropic's multi-agent research system: the lead agent gives each subagent an objective, an output format, guidance on tools and clear task boundaries, and scales effort to the task; vague delegation led subagents to duplicate or miss work. The role brief and the caps follow it.
- OpenMontage, AgentReel and the implement-orchestrated workflow, reviewed for routing review findings to their owner, resuming the agent that did the work, and logging decisions.

## Not doing

- No orchestration framework (LangGraph, CrewAI): they orchestrate raw model calls and would rebuild the file editing, shell, MCP servers, skills, plugin and the user's own login that the coding agent already has.
- No role per tool. Roles follow the expertise and context a person in that job holds.
