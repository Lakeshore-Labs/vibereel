# The role brief

[README](../../../README.md) · [Pipeline](../../../docs/pipeline.md) · [Handoff files](handoff.md)

Every role skill (`film-<role>/SKILL.md`) opens with the same six sections, in this order, and the orchestrator's message starting or resuming a role fills in the same six for that run. A role that knows its objective, its exact inputs, its output and its limits does not have to guess them from a long conversation.

| Section | Says |
| --- | --- |
| **Objective** | What the role is for, in one or two sentences, and what good looks like. |
| **Inputs** | The paths it reads, always including `decisions.md`; on a fix, the defects from `critique.md` that name it. |
| **Output** | The file it writes, its header (`stage`, `status`, and `round` where it has one) and its sections; the decisions it appends to `decisions.md`. |
| **Tools and skills** | The skills it loads (preloaded in Claude Code; otherwise opened by path from `.claude/skills/<name>/` or `.agents/skills/<name>/`), its references, and the commands or MCP servers it uses. |
| **Boundaries** | What it must not do: other roles' files, spending, asking the user, judging its own work. |
| **Return** | The path of each file it wrote and one line: its status and what the orchestrator needs to know. |

The method (how the role does its work) follows these sections.

## The orchestrator's message

```text
Objective: <the stage, or "fix these defects">
Inputs: videos/<slug>/brief.md, videos/<slug>/script.md, videos/<slug>/decisions.md, ...
Output: videos/<slug>/storyboard.md (stage: direct), decisions appended to decisions.md
Boundaries: <anything this run adds: only these defects, no recording, ...>
Return: the path and one line
```

Paths only: never a summary of the files. The role reads them itself.
