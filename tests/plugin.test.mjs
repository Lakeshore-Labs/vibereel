import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

const json = (file) => JSON.parse(readFileSync(file, 'utf8'))

// This repo is a Claude Code plugin and its single-plugin marketplace (Codex reads the same two files): the make-film
// skill from skills/, and the two MCP servers from .mcp.json, pinned.
test('the plugin ships make-film and the pinned MCP servers, at the package version', () => {
  const plugin = json('.claude-plugin/plugin.json')
  const marketplace = json('.claude-plugin/marketplace.json')
  assert.equal(plugin.name, 'vibereel')
  assert.equal(plugin.version, json('package.json').version)
  assert.deepEqual(marketplace.plugins.map((p) => [p.name, p.source]), [['vibereel', './']])
  // The skill sets up a project from the same release, and the project depends on it: the tarball `pnpm pack` makes,
  // attached to the GitHub Release.
  const tarball = `https://github.com/Lakeshore-Labs/vibereel/releases/download/v${plugin.version}/lakeshore-labs-vibereel-${plugin.version}.tgz`
  assert.ok(readFileSync('skills/make-film/SKILL.md', 'utf8').includes(`pnpm dlx ${tarball} init`))
  assert.equal(json('templates/project/package.json').dependencies['@lakeshore-labs/vibereel'], tarball)
  const { mcpServers } = json('.mcp.json')
  assert.deepEqual(Object.keys(mcpServers), ['shadcn', 'playwright'])
  for (const { args } of Object.values(mcpServers)) assert.match(args[0], /@\d+\.\d+\.\d+$/)
})
