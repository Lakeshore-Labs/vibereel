# Contributing

Thanks for helping. To work on the library:

```sh
pnpm install --frozen-lockfile
pnpm build
pnpm typecheck
pnpm lint && pnpm knip && pnpm dup
pnpm test
```

This repository is also the plugin and its marketplace: `.claude-plugin/plugin.json` and `marketplace.json` (Claude Code reads them, and Codex reads them too), the skill in `skills/make-film`, and the MCP servers in `.mcp.json`, which is also what an agent working on the library gets here. A release bumps the `version` in `package.json`, `plugin.json` and the `init` line in `SKILL.md` together (`tests/plugin.test.mjs` checks), and `claude plugin validate .` checks the manifests.

The integration tests use Google Chrome and FFmpeg; Remotion downloads its own headless browser for the render tests. To try a build in a project, run `pnpm pack` and install the tarball there.
