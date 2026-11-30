import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const command = fileURLToPath(new URL('../scripts/new.mjs', import.meta.url))
test('new creates a named project and preserves an existing project', t => {
  const cwd = mkdtempSync(path.join(tmpdir(), 'video-vibe-new-'))
  t.after(() => rmSync(cwd, { recursive: true, force: true }))
  mkdirSync(path.join(cwd, 'projects'))
  const create = name => spawnSync(process.execPath, [command, name], { cwd, encoding: 'utf8' })
  const made = create('atlas')
  assert.equal(made.status, 0, made.stderr)
  const project = path.join(cwd, 'projects/atlas')
  assert.equal(JSON.parse(readFileSync(path.join(project, 'package.json'))).name, 'atlas-film')
  assert.match(readFileSync(path.join(project, 'src/Root.tsx'), 'utf8'), /createComposition/)
  writeFileSync(path.join(project, 'brand.json'), 'my edit')
  assert.notEqual(create('atlas').status, 0)
  assert.equal(readFileSync(path.join(project, 'brand.json'), 'utf8'), 'my edit')
  assert.notEqual(create('../escape').status, 0)
})
