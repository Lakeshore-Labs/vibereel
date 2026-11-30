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
  mkdirSync(path.join(cwd, 'product'))
  const create = name => spawnSync(process.execPath, [command, name], { cwd, encoding: 'utf8' })
  const made = create('product/Atlas Video')
  assert.equal(made.status, 0, made.stderr)
  const project = path.join(cwd, 'product/Atlas Video')
  assert.equal(JSON.parse(readFileSync(path.join(project, 'package.json'))).name, 'atlas-video-film')
  assert.match(readFileSync(path.join(project, 'src/Root.tsx'), 'utf8'), /createComposition/)
  assert.match(readFileSync(path.join(project, '.gitignore'), 'utf8'), /node_modules\//)
  writeFileSync(path.join(project, 'brand.json'), 'my edit')
  assert.notEqual(create(project).status, 0)
  assert.equal(readFileSync(path.join(project, 'brand.json'), 'utf8'), 'my edit')
  assert.equal(JSON.parse(readFileSync(path.join(project, 'package.json'))).dependencies['@lakeshore-labs/video-vibe'].startsWith('workspace:'), false)
})

test('new --name sets the package and brand names, and the template can import playwright', t => {
  const cwd = mkdtempSync(path.join(tmpdir(), 'video-vibe-new-'))
  t.after(() => rmSync(cwd, { recursive: true, force: true }))
  const made = spawnSync(process.execPath, [command, 'film', '--name', 'Acme Cloud'], { cwd, encoding: 'utf8' })
  assert.equal(made.status, 0, made.stderr)
  const pkg = JSON.parse(readFileSync(path.join(cwd, 'film/package.json')))
  assert.equal(pkg.name, 'acme-cloud-film')
  assert.ok(pkg.dependencies.playwright)
  assert.equal(JSON.parse(readFileSync(path.join(cwd, 'film/brand.json'))).name, 'Acme Cloud')
  assert.notEqual(spawnSync(process.execPath, [command, 'film2', '--name'], { cwd }).status, 0)
})
