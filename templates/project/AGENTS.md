# Agents

This is a vibereel project: product films made of recordings (`recordings/`), videos (`videos/<slug>/video.tsx`, `narration.yaml`) and `vibereel.config.yaml`.

- To make or change a film, follow the `make-film` skill: `.claude/skills/make-film/SKILL.md` (`.agents/skills/` for Codex, after `pnpm install`).
- Read its references (`.claude/skills/make-film/references/`) at the step that names them: recording, narration, composing, framing, CLI.
- After each change, run `pnpm vibereel review <version> --changed` and read the sheets: compare them against `references/framing.md`, and read the visible text in every frame for names, emails, paths and hostnames.
- Ask before spending: ElevenLabs voice (`voice` without `--draft`) or music, recording a signed-in app, and pushing or publishing anything.
