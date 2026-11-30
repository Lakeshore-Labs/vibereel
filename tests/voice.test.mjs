import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { test } from 'node:test'

test('voice generates independent takes for a beat and its alternate line, then reuses both offline', (t) => {
  const project = mkdtempSync(path.join(tmpdir(), 'film-test-'))
  t.after(() => rmSync(project, { recursive: true, force: true }))
  mkdirSync(path.join(project, 'beats/intro'), { recursive: true })
  writeFileSync(path.join(project, 'brand.json'), JSON.stringify({voice: {id: 'demo', name: 'Demo', model: 'test', settings: {}, transcribe: 'test'}}))
  writeFileSync(path.join(project, 'beats/intro/vo.txt'), 'Hello')
  writeFileSync(path.join(project, 'beats/intro/vo.short.txt'), 'Hi')
  const mock = path.join(project, 'speech.mjs')
  writeFileSync(mock, `globalThis.fetch = async (url, options) => {
    if (url.includes('/text-to-speech/')) return new Response(JSON.parse(options.body).text)
    return Response.json({ words: [{type: 'word', text: 'spoken', start: 0, end: 1}] })
  }`)
  const run = (args, key) => spawnSync(process.execPath, [...args, 'scripts/voice.mjs', project], {
    cwd: new URL('../', import.meta.url), encoding: 'utf8', env: {...process.env, ELEVENLABS_API_KEY: key},
  })
  const first = run(['--import', mock], 'test')
  assert.equal(first.status, 0, first.stderr)
  const out = path.join(project, 'public/intro')
  assert.deepEqual(readdirSync(out).sort(), ['transcript.json','transcript.short.json','vo.json','vo.mp3','vo.short.json','vo.short.mp3'])
  assert.equal(readFileSync(path.join(out, 'vo.mp3'), 'utf8'), 'Hello')
  assert.equal(readFileSync(path.join(out, 'vo.short.mp3'), 'utf8'), 'Hi')
  const cached = run([], '')
  assert.equal(cached.status, 0, cached.stderr)
})
