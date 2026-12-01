// `video-vibe record recordings/<name>.yaml`: webreel steps run by the Playwright recorder, logged with their times and
// target rects; selector redactions masked in every captured frame; included steps; expect results in events.json.
import assert from 'node:assert/strict'
import { execFile, execFileSync } from 'node:child_process'
import { promisify } from 'node:util'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { recordedSchema } from '@lakeshore-labs/video-vibe'

const cli = fileURLToPath(new URL('../scripts/cli.mjs', import.meta.url))
// A save button that shows "Saved", and a private email in the corner, white on red so a leak is visible.
const page = `<!doctype html><body style="margin:0;background:#fff;font:40px sans-serif">
<span class="who" style="position:fixed;left:0;top:0;width:400px;height:100px;background:#f00;color:#fff">someone@example.com</span>
<span class="who" style="position:fixed;left:1500px;top:0;width:400px;height:100px;background:#f00;color:#fff">another@example.com</span>
<button id="save" style="position:fixed;left:760px;top:500px;width:400px;height:80px;font:40px sans-serif" onclick="setTimeout(() => document.body.insertAdjacentHTML('beforeend', '<p id=done style=position:fixed;left:760px;top:700px>Saved</p>'), 300)">Save</button>
</body>`

const pixel = (video, seconds, x, y) => {
  const raw = execFileSync('ffmpeg', ['-v', 'error', '-ss', String(seconds), '-i', video, '-frames:v', '1', '-vf', `crop=2:2:${x}:${y}`, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'])
  return [...raw.subarray(0, 3)]
}

test('record runs a recording file’s steps, logging each with its rect, masking redactions and checking expects', { timeout: 120_000 }, async (t) => {
  const server = createServer((_, res) => res.writeHead(200, { 'content-type': 'text/html' }).end(page))
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  t.after(() => server.close())
  const dir = mkdtempSync(path.join(tmpdir(), 'video-vibe-steps-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  mkdirSync(path.join(dir, 'recordings/include'), { recursive: true })
  writeFileSync(path.join(dir, 'recordings/include/ready.yaml'), 'steps:\n  - { action: pause, ms: 400, label: ready }\n')
  writeFileSync(path.join(dir, 'recordings/app.yaml'), `
url: /
baseUrl: http://127.0.0.1:${server.address().port}
viewport: { width: 1920, height: 1080 }
waitFor: '#save'
include: [include/ready.yaml]
steps:
  - { action: click, text: Save, label: save }
  - { action: wait, text: Saved, timeout: 5000, label: saved }
  - { action: pause, ms: 400 }
redact:
  - { selector: '.who' }
expect:
  - { label: Saved once, text: Saved, count: 1 }
  - { label: No error, selector: '.error' }
  - { label: The second address, selector: '.who', text: another }
`)
  // Asynchronously: the page's server runs in this process. From the project directory, as the CLI is used.
  await promisify(execFile)(process.execPath, [cli, 'record', 'recordings/app.yaml'], { cwd: dir, env: { ...process.env, HOST_ORIGIN: '' } })
  const events = recordedSchema.parse(JSON.parse(readFileSync(path.join(dir, '.video-vibe/captures/app/events.json'), 'utf8')))
  assert.deepEqual(events.events.map((e) => [e.name, e.type, e.action]),
    [['ready', 'step', 'pause'], ['save', 'step', 'click'], ['saved', 'step', 'wait'], ['step-4', 'step', 'pause']])
  const [ready, save, saved] = events.events
  assert.ok(ready.t >= 0 && ready.end > ready.t && save.t >= ready.end - 0.01 && saved.end >= saved.t)
  assert.deepEqual(save.rect, { x: 760, y: 500, w: 400, h: 80 })
  assert.deepEqual([save.x, save.y], [960, 540])
  assert.ok(saved.rect && saved.rect.y >= 700)
  assert.deepEqual(events.expects, [{ label: 'Saved once', pass: true }, { label: 'No error', pass: false, detail: 'found 0' }, { label: 'The second address', pass: true }])
  assert.equal(events.cutIn, ready.t)
  // The private corner is masked black in the footage (captured at 2x); the button is not.
  const footage = path.join(dir, '.video-vibe/captures/app/raw.mp4')
  for (const p of pixel(footage, 0.2, 100, 50)) assert.ok(p < 40, 'the first redacted email is masked')
  for (const p of pixel(footage, 0.2, 3400, 100)) assert.ok(p < 40, 'every match of the selector is masked')
  assert.ok(pixel(footage, 0.2, 1900, 1060).some((p) => p > 100))
})

test('a bad recording file is named with its issue, before Chrome starts', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'video-vibe-steps-'))
  try {
    mkdirSync(path.join(dir, 'recordings'))
    writeFileSync(path.join(dir, 'recordings/bad.yaml'), 'url: /\nsteps:\n  - { action: click }\n')
    assert.throws(() => execFileSync(process.execPath, [cli, 'record', 'recordings/bad.yaml'], { cwd: dir, encoding: 'utf8', stdio: 'pipe' }),
      (error) => /bad\.yaml is not valid: steps\.0: This step needs text or a selector/.test(error.stderr))
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
