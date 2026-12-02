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
  // The skill sets up a project from the same release.
  assert.match(readFileSync('skills/make-film/SKILL.md', 'utf8'), new RegExp(`vibereel\\.git#v${plugin.version.replaceAll('.', '\\.')} init`))
  const { mcpServers } = json('.mcp.json')
  assert.deepEqual(Object.keys(mcpServers), ['shadcn', 'playwright'])
  for (const { args } of Object.values(mcpServers)) assert.match(args[0], /@\d+\.\d+\.\d+$/)
})
