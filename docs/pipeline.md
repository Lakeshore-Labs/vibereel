# The film pipeline: roles, handoff files and gates (design, for review)

## Why split the work

A single agent making a film has to hold the product's code, the brief, the copy skills (`copywriting`, the hook system, the script reference), snapcn's skills and component docs, Remotion's rules, the footage and the build at once. In every test run it ran out of attention for the reading: it skimmed snapcn and the copy guidance, designed its own layouts, and approved its own frames. Studios split this work for the same reason: each role works in a small context, with its own expertise, and hands the next role a document, not its whole head. The maker never signs off their own work.

## Roles

Each role is a fresh agent. It reads only its input files, loads only its skills, writes one handoff file, and returns the file's path and a one-line status.

| Role | Reads | Skills it loads | Writes |
| --- | --- | --- | --- |
| **research** | the product: README, docs, UI code, tests and fixtures | `film-research` | `brief.md` (audience, pitch, length, must-show, look, how the product will appear: `Live`, replay or live recording) and `facts.md` (every claim the film may make, with its source) |
| **script** | `brief.md`, `facts.md` | `film-script`, `copywriting`, `ad-creative` | `script.md` (storylines considered, the chosen one, per beat: VO, on-screen copy) and `narration.yaml` |
| **direct** | `brief.md`, `script.md` | `film-direct`, `snapcn`, the matching snapcn film skill (`remotion-product-demo`, `remotion-launch-video` or `remotion-explainer-video`) | `storyboard.md` (per beat: snapcn component or product footage in a snapcn scene, frames, camera, what was searched) |
| **footage** | `storyboard.md` (product beats), the product | `film-footage` (recording, `Live`) | `recordings/*.yaml` and captures, or `Live` components and their fakes; `footage.md` listing them |
| **build** | `storyboard.md`, `script.md`, `footage.md` | `film-build`, `remotion-best-practices`, the docs of the snapcn components the storyboard names | `videos/<slug>/video.tsx`, draft voice, `review` sheets |
| **critique** | the review sheets, `storyboard.md`, `brief.md`, `facts.md` (never the code) | `film-critique` (snapcn's render audit, design defaults and anti-patterns, framing, privacy, the copywriting check) | `critique.md`: defects with frame numbers, or `pass` |
| **finish** | the approved cut | `film-finish`, ElevenLabs' `text-to-speech` and `music` | paid voice, music, `render --master`, the final MP4 |

## Handoff files are the pipeline's state

All handoff files live in `videos/<slug>/` with a small header:

```yaml
---
stage: script
status: draft | ready | approved
---
```

The state of a film is what is on disk, as with make or dbt: a new session, a different agent or a person picks up at the first file that is not `approved`. You read and edit exactly what the next role will see. `vibereel status [slug]` prints each stage and what waits for approval.

## The orchestrator and the gates

`make-film` becomes a short orchestrator. It reads the state, starts the next role with only that role's input paths, checks the file the role wrote, and stops at the gates:

1. **Brief gate**: after research. The user confirms or corrects `brief.md` and `facts.md`.
2. **Script and storyboard gate**: after script and direct. The user approves both, with style frames: the build role renders 3-4 key beats with `review --frame` before the full build, so the look is approved on stills, the cheap point.
3. **Critique loop**: build, then critique, then build fixes the listed defects, until critique writes `pass` (at most 3 rounds, then the orchestrator shows the user what is left).
4. **Spend gate**: finish never spends ElevenLabs credits or publishes without the user's yes.

Roles never ask the user anything (neither host lets a subagent do it): a role that needs an answer writes the question into its file with `status: draft`, and the orchestrator asks.

## How each host runs it

The role's instructions live in one place: its skill (`skills/film-<role>/SKILL.md`), plain markdown both hosts read. The per-host agent definitions are thin wrappers around it.

- **Claude Code**: the plugin ships `agents/<role>.md`. Frontmatter `skills:` preloads the role's skill and its upstream skills (full content injected at start), `tools`/`disallowedTools` limit what it can do (critique gets no Edit or Bash), `model` per role. The orchestrator starts them with the `Agent` tool and waits for each. MCP servers come from the plugin's `.mcp.json` (a plugin agent cannot declare its own).
- **Codex**: native subagents (`spawn_agent` with `agent_type`), each with fresh context by default. A plugin cannot ship Codex roles, so `vibereel init` writes `.codex/agents/<role>.toml` into the project: `name`, `description`, `developer_instructions` ("use the $film-<role> skill"), `model`, and `[[skills.config]]` turning off the skills the role must not load. Subagents inherit the parent's sandbox and approvals.
- **Headless, later** (a web app, CI): the Claude Agent SDK loads the same plugin (`plugins: [{ type: 'local', path }]`) and its agents; the Codex SDK runs the same roles as threads. The role skills and handoff files are unchanged.

## To verify before building

- Claude Code: that a plugin agent's `skills:` resolves the project's pinned skills (`.claude/skills/snapcn`) by bare name, not only plugin skills.
- Codex: that a role TOML in `.codex/agents/` with `[[skills.config]]` limits its skills as documented, and that `codex exec` runs the orchestrator end to end with `multi_agent` on.
- Whether `direct` and `script` can run in parallel (the storyboard depends on the script's beats, so probably not).

## Not doing

- No orchestration framework (LangGraph, CrewAI): they orchestrate raw model calls and would rebuild the file editing, shell, MCP servers, skills, plugin and the user's own login that the coding agent already has.
- No role per tool. Roles follow the expertise and context a person in that job holds.
