# Agents

This is a vibereel project: product films made of recordings (`recordings/`), videos (`videos/<slug>/video.tsx`, `narration.yaml`) and `vibereel.config.yaml`.

- To make or change a film, use the `make-film` skill (`.claude/skills/make-film/SKILL.md`, `.agents/skills/` for Codex, after `pnpm install`). It is the orchestrator: it starts a role per stage (research, script, direct, footage, build, critique, finish), each with its own `film-<role>` skill, and stops for your approval at the gates.
- A film's state is its handoff files in `videos/<slug>/` (`brief.md`, `facts.md`, `script.md`, `storyboard.md`, `frames.md`, `footage.md`, `build.md`, `critique.md`, `finish.md`) and the decision log `decisions.md`; the roles write them. `pnpm vibereel status` shows where each film is and what waits for you.
- Codex runs the roles from `.codex/agents/` (written by `vibereel init`; `pnpm vibereel init --agents .` writes them again) when this project is trusted.
- Ask before spending: ElevenLabs voice (`voice` without `--draft`) or music, recording a signed-in app, and pushing or publishing anything.
