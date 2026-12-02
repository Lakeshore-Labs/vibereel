import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import { parse } from 'yaml'
import { roles } from '@lakeshore-labs/vibereel/node'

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

// The film pipeline (docs/pipeline.md): one Claude Code agent per role in agents/, each preloading its own film-<role>
// skill and the upstream skills roles.ts names, and nothing in agents/ that is not a role.
test('the plugin ships an agent and a skill per pipeline role', () => {
  assert.deepEqual(readdirSync('agents').sort(), roles.map((r) => `${r.name}.md`).sort())
  for (const role of roles) {
    const text = readFileSync(`agents/${role.name}.md`, 'utf8')
    const header = parse(/^---\n([\s\S]*?)\n---\n/u.exec(text)[1])
    assert.equal(header.name, role.name)
    assert.equal(header.description, role.description)
    assert.deepEqual(header.skills, role.skills)
    assert.equal(header.skills[0], `film-${role.name}`)
    assert.equal(header.model, role.model)
    assert.equal(header.maxTurns, role.maxTurns)
    // Footage and build run uncapped (the critique loop's rounds and the spend gate hold them); the others are capped.
    assert.equal(header.maxTurns === undefined, ['footage', 'build'].includes(role.name), role.name)
    const skill = readFileSync(`skills/film-${role.name}/SKILL.md`, 'utf8')
    assert.equal(parse(/^---\n([\s\S]*?)\n---\n/u.exec(skill)[1]).name, `film-${role.name}`)
    // Every role skill opens with the role brief's six sections, in order (skills/make-film/references/role-brief.md).
    assert.deepEqual([...skill.matchAll(/^## (.+)$/gmu)].map((m) => m[1]).slice(0, 6), ['Objective', 'Inputs', 'Output', 'Tools and skills', 'Boundaries', 'Return'], role.name)
    // Every upstream skill a role loads or reads is one the project installs.
    const pinned = json('package.json').skills.flatMap((s) => s.skills)
    for (const name of [...role.skills, ...role.reads].filter((s) => !s.startsWith('film-'))) assert.ok(pinned.includes(name), `${role.name}: ${name}`)
  }
  // Critique and research only read and write their own file: no shell, no Edit.
  for (const name of ['critique', 'research']) assert.doesNotMatch(parse(/^---\n([\s\S]*?)\n---\n/u.exec(readFileSync(`agents/${name}.md`, 'utf8'))[1]).tools, /Bash|Edit/)
  assert.ok(existsSync('skills/make-film/references/handoff.md'))
  // Agents load from the default agents/ folder: an `agents` list in plugin.json would replace it with only those listed.
  assert.equal(json('.claude-plugin/plugin.json').agents, undefined)
})
