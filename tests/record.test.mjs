import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { test } from 'node:test'
import { pathToFileURL } from 'node:url'

const cli = path.resolve('scripts/cli.mjs')

// A page that is white, black while it "loads" for 2 s after the click, then green and done.
const page = `<!doctype html><title>t</title><style>body{margin:0;height:100vh;background:#fff}button{position:absolute;left:20px;top:20px}</style>
<button onclick="document.body.style.background='#000';setTimeout(()=>{document.body.style.background='#0f0';document.body.append('Finished')},2000)">Go</button>`

function record(steps, expect = '') {
  const dir = mkdtempSync(path.join(tmpdir(), 'vibereel-record-test-'))
  mkdirSync(path.join(dir, 'recordings'))
  writeFileSync(path.join(dir, 'page.html'), page)
  writeFileSync(path.join(dir, 'recordings/app.yaml'), `url: ${pathToFileURL(path.join(dir, 'page.html')).href}\nviewport: { width: 320, height: 200 }\nsteps:\n${steps}${expect}`)
  const run = spawnSync(process.execPath, [cli, 'record', 'recordings/app.yaml'], { cwd: dir, encoding: 'utf8', env: { ...process.env, HEADLESS: '1' } })
  const out = path.join(dir, '.vibereel/captures/app')
  return { run, out, video: path.join(out, 'raw.mp4'), events: () => JSON.parse(readFileSync(path.join(out, 'events.json'), 'utf8')) }
}
const steps = (wait) => `  - { action: pause, ms: 1000, label: before }
  - { action: click, text: Go, label: go }
  - { action: wait, text: Finished, label: loading${wait} }
  - { action: pause, ms: 1000, label: after }
`
const seconds = (file) => Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file]))
// The picture's colour, right of the button, at a moment of the footage.
const colour = (file, t) => {
  const [r, g, b] = execFileSync('ffmpeg', ['-v', 'error', '-ss', String(t), '-i', file, '-frames:v', '1', '-vf', 'crop=200:200:400:150,scale=1:1', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'])
  return r > 200 && g > 200 && b > 200 ? 'white' : g > 200 ? 'green' : r + g + b < 60 ? 'black' : `${r},${g},${b}`
}

test('a step can play faster, and the events stay on the footage', () => {
  const plain = record(steps(''))
  const fast = record(steps(', speed: 4'))
  for (const r of [plain, fast]) assert.equal(r.run.status, 0, r.run.stderr)
  for (const r of [plain, fast]) {
    const { duration, events } = r.events()
    assert.ok(Math.abs(seconds(r.video) - duration) < 0.1, `${seconds(r.video)} s of footage, ${duration} in events.json`)
    const at = Object.fromEntries(events.map((e) => [e.name, e]))
    assert.equal(colour(r.video, at.before.t + 0.5), 'white')
    assert.equal(colour(r.video, at.after.t + 0.5), 'green')
    r.wait = at.loading.end - at.loading.t
  }
  assert.ok(plain.wait > 1.6 && plain.wait < 2.6, `plain wait ${plain.wait}`)
  assert.ok(Math.abs(fast.wait - plain.wait / 4) < 0.15, `fast wait ${fast.wait}`)
})

test('a take whose expect fails is a failed take, with no footage', () => {
  const good = record(steps(', speed: 8'), 'expect:\n  - { label: It finished, text: Finished }\n')
  assert.equal(good.run.status, 0, good.run.stderr)
  const bad = record(steps(', speed: 8'), 'expect:\n  - { label: It shows a receipt, text: Receipt }\n')
  assert.equal(bad.run.status, 1)
  assert.match(bad.run.stderr, /"It shows a receipt" found 0/)
  assert.ok(existsSync(path.join(bad.out, 'failed.json')))
  assert.ok(!existsSync(bad.video) && !existsSync(path.join(bad.out, 'events.json')))
})
