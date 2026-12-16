# Contributing

Thanks for helping. To work on the library:

```sh
pnpm install --frozen-lockfile
pnpm build
pnpm typecheck
pnpm lint && pnpm knip && pnpm dup
pnpm test
```

This repository is also the plugin and its marketplace: `.claude-plugin/plugin.json` and `marketplace.json` (Claude Code reads them, and Codex reads them too), the skills in `skills/` (`make-film`, which makes a film in one context and has the staged pipeline as an option, and a `film-<role>` skill per pipeline role), the role agents in `agents/` (they follow `src/node/roles.ts`, which also writes the Codex roles; `tests/plugin.test.mjs` checks they agree), and the MCP servers in `.mcp.json`, which is also what an agent working on the library gets here. A release bumps the `version` in `package.json`, `plugin.json`, the `init` line in `SKILL.md` and the template's `package.json` together (`tests/plugin.test.mjs` checks), and `claude plugin validate .` checks the manifests. Projects install the release from the tarball `pnpm pack` makes (`lakeshore-labs-vibereel-<version>.tgz`), attached to the GitHub Release for tag `v<version>`, so they never build vibereel.

The integration tests use Google Chrome and FFmpeg; Remotion downloads its own headless browser for the render tests. To try a build in a project, run `pnpm pack` and install the tarball there.
