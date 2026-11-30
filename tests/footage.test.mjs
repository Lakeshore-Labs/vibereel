import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const cli = fileURLToPath(new URL('../scripts/cli.mjs', import.meta.url))

test('external footage and recorded footage share the same mark review command', t => {
  const cwd = mkdtempSync(path.join(tmpdir(), 'video-vibe-footage-'))
  t.after(() => rmSync(cwd, { recursive: true, force: true }))
  const source = path.join(cwd, 'source.mp4')
  execFileSync('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', 'color=blue:s=16x16:r=4:d=1', '-c:v', 'libx264', source])
  const run = (...args) => spawnSync(process.execPath, [cli, ...args], { cwd, encoding: 'utf8' })
  assert.match(run('import', 'clip', source, '--mark', 'later=2').stderr, /Invalid --mark/)
  const result = run('import', 'clip', source, '--mark', 'end=1', '--mark', '<start>=0.25')
  assert.equal(result.status, 0, result.stderr)
  const publicDir = path.join(cwd, 'public/clip')
  const file = path.join(publicDir, 'events.json')
  const meta = JSON.parse(readFileSync(file))
  assert.deepEqual(meta.size, { width: 16, height: 16 })
  assert.equal(meta.cutIn, 0.25)
  assert.deepEqual(readFileSync(path.join(publicDir, 'footage.mp4')), readFileSync(source))
  assert.match(run('import', 'clip', source).stderr, /already exists/)
  delete meta.events[0].type // Legacy recorder format.
  meta.events.unshift({ name: 'click', t: 0, x: 1, y: 2 }, { name: 'terminal', type: 'sh', t: 0 })
  writeFileSync(file, JSON.stringify(meta))
  const review = run('contact', 'clip')
  assert.equal(review.status, 0, review.stderr)
  const sheet = review.stdout.trim()
  assert.deepEqual(readdirSync(path.dirname(sheet)), ['001.png', '002.png', 'index.html'])
  const html = readFileSync(sheet, 'utf8')
  assert.match(html, /&lt;start&gt;/)
  assert.doesNotMatch(html, /terminal|click/)
  writeFileSync(path.join(publicDir, 'failed.json'), JSON.stringify({ message: 'Retry this take.' }))
  assert.match(run('contact', 'clip').stderr, /Retry this take/)
  assert.equal(existsSync(sheet), true)
})
