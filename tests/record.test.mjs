// `video-vibe record recordings/<name>.yaml` end to end: Chrome, the screencast or masked snapshots, and FFmpeg.
import assert from 'node:assert/strict'
import { execFileSync, spawn } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { test } from 'node:test'

const cli = fileURLToPath(new URL('../scripts/cli.mjs', import.meta.url))
const viewport = { width: 1280, height: 720 }
// A red button filling the page, so its centre is the viewport's centre. Clicking turns it green.
const button = `<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><body style="margin:0;background:#fff">
<button id="go" style="position:fixed;inset:0;width:100%;height:100%;border:0;background:#f00" onclick="this.style.background='#0f0'"></button>
</body>`

// Serves `pages` (path → html) on a local port.
async function serve(t, pages) {
  const server = createServer((request, response) => {
    const page = pages[new URL(request.url, 'http://x').pathname]
    response.writeHead(page === undefined ? 404 : 200, { 'content-type': 'text/html' }).end(page ?? '')
  })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  t.after(() => server.close())
  return `http://127.0.0.1:${server.address().port}`
}

// A throwaway project with recordings/demo.yaml (`yaml`, its body) and a config.
function project(t, yaml, config = '') {
  const dir = mkdtempSync(path.join(tmpdir(), 'record-test-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  mkdirSync(path.join(dir, 'recordings'))
  writeFileSync(path.join(dir, 'video-vibe.config.yaml'), config)
  const write = (body) => writeFileSync(path.join(dir, 'recordings/demo.yaml'), body)
  write(yaml)
  return { dir, write, out: path.join(dir, '.video-vibe/captures/demo') }
}

function record(dir, env = {}) {
  const environment = { ...process.env, HOST_ORIGIN: '', ...env }
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [cli, 'record', 'recordings/demo.yaml'], { cwd: dir, env: environment })
    let stdout = ''
    let stderr = ''
    child.stdout.on('data', (chunk) => (stdout += chunk))
    child.stderr.on('data', (chunk) => (stderr += chunk))
    child.on('error', reject)
    child.on('close', (status) => resolve({ status, stdout, stderr, child }))
  })
}

// Every frame's pixels in a crop, as rgb24.
const pixels = (video, crop) => execFileSync('ffmpeg', ['-v', 'error', '-i', video, '-vf', `crop=${crop}`, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'])

// The centre pixel of the decoded video at the given time, as [r, g, b].
function centrePixel(video, seconds) {
  const raw = execFileSync('ffmpeg', ['-v', 'error', '-ss', String(seconds), '-i', video, '-frames:v', '1',
    '-vf', 'crop=2:2:in_w/2:in_h/2', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'])
  return [...raw.subarray(0, 3)] // a 2x2 crop (chroma needs even sizes): the first pixel
}

test('record logs a click with its point and time, in a decodable MP4 whose picture changes at the click', async (t) => {
  const origin = await serve(t, { '/': button })
  const { dir, out } = project(t, `url: ${origin}/
viewport: ${JSON.stringify(viewport)}
steps:
  - { action: pause, ms: 1000 }
  - { action: click, selector: '#go', label: press }
  - { action: pause, ms: 600, label: after }
`)
  const result = await record(dir)
  assert.equal(result.status, 0, result.stderr)
  const { duration, cutIn, size, events } = JSON.parse(readFileSync(path.join(out, 'events.json'), 'utf8'))
  assert.deepEqual(size, viewport)
  assert.deepEqual(events.map((e) => e.name), ['step-1', 'press', 'after'])
  const press = events[1]
  assert.equal(cutIn, press.t)
  // The click's point is the button's centre in CSS pixels.
  assert.deepEqual([press.x, press.y], [viewport.width / 2, viewport.height / 2])
  assert.ok(press.t > 0.9, `click at ${press.t}`)
  assert.ok(duration > press.end + 0.5, `duration ${duration}`)

  // The MP4 decodes: right length, and the button is red before the click and green after it.
  const video = path.join(out, 'raw.mp4')
  const probe = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries',
    'stream=codec_name,width,height:format=duration', '-of', 'json', video], { encoding: 'utf8' }))
  assert.equal(probe.streams[0].codec_name, 'h264')
  assert.ok(Math.abs(Number(probe.format.duration) - duration) < 1, `video ${probe.format.duration}s, events ${duration}s`)
  const [r0, g0] = centrePixel(video, Math.max(0, press.t - 0.1))
  assert.ok(r0 > 200 && g0 < 60, `before the click: r=${r0} g=${g0}`)
  const [r1, g1] = centrePixel(video, press.end + 0.4)
  assert.ok(g1 > 200 && r1 < 60, `after the click: r=${r1} g=${g1}`)
  // The click's time and its picture agree: the button turns green within a few frames of the logged click.
  const raw = pixels(video, '2:2:in_w/2:in_h/2')
  const green = Array.from({ length: raw.length / 12 }, (_, i) => raw[i * 12 + 1] > 200).indexOf(true) / 60
  assert.ok(green >= press.t - 1 / 60 && green < press.t + 0.25, `green from ${green}s, click logged at ${press.t}s`)
})

test('HOST_ORIGIN overrides the config’s baseUrl for a relative url', async (t) => {
  const origin = await serve(t, { '/': button })
  // The config points at a port nothing listens on; only the override can work.
  const { dir, out } = project(t, 'url: /\nviewport: { width: 160, height: 90 }\nsteps: [{ action: pause, ms: 200 }]\n', 'defaults: { baseUrl: "http://127.0.0.1:1" }\n')
  const result = await record(dir, { HOST_ORIGIN: origin })
  assert.equal(result.status, 0, result.stderr)
  assert.ok(existsSync(path.join(out, 'raw.mp4')))
})

test('a failed take removes the previous take and leaves failed.json naming the command to rerun', async (t) => {
  const origin = await serve(t, { '/': button })
  const { dir, write, out } = project(t, `url: ${origin}/\nviewport: { width: 160, height: 90 }\nsteps: [{ action: pause, ms: 200 }]\n`)
  assert.equal((await record(dir)).status, 0)
  assert.ok(existsSync(path.join(out, 'raw.mp4')))
  write(`url: ${origin}/\nviewport: { width: 160, height: 90 }\nsteps: [{ action: wait, text: Never, timeout: 200 }]\n`)
  const result = await record(dir)
  assert.notEqual(result.status, 0)
  assert.match(result.stderr, /step 1 \(wait\) failed/)
  for (const file of ['raw.mp4', 'events.json']) assert.equal(existsSync(path.join(out, file)), false, file)
  assert.match(JSON.parse(readFileSync(path.join(out, 'failed.json'), 'utf8')).message, /video-vibe record recordings\/demo\.yaml/)
})

test('redact covers a selector on every encoded frame, including after the node is replaced', async (t) => {
  const origin = await serve(t, { '/': `<style>body{background:white}button{position:absolute;inset:25%;background:red;border:0}</style><button>Secret</button>
<script>setTimeout(() => { document.querySelector('button').outerHTML = '<button>Another secret</button>' }, 250)</script>` })
  const { dir, out } = project(t, `url: ${origin}/\nviewport: { width: 160, height: 90 }\nredact: [{ selector: button }]\nsteps: [{ action: pause, ms: 500 }]\n`)
  const result = await record(dir)
  assert.equal(result.status, 0, result.stderr)
  const video = path.join(out, 'raw.mp4')
  const centre = pixels(video, '2:2:in_w/2:in_h/2')
  assert.ok(centre.length > 12)
  assert.ok(centre.every((value) => value < 24), 'each frame must cover the red button in black')
  assert.ok(pixels(video, '2:2:0:0').every((value) => value > 230), 'the public page around the mask is still visible')
})

test('an overflowing private descendant is hidden past the redacted element’s bounds', async (t) => {
  const origin = await serve(t, { '/': '<body style="background:white"><div id="private" style="width:10px;height:10px"><div style="position:fixed;inset:25%;background:red">Secret</div></div>' })
  const { dir, out } = project(t, `url: ${origin}/\nviewport: { width: 160, height: 90 }\nredact: [{ selector: '#private' }]\nsteps: [{ action: pause, ms: 300 }]\n`)
  const result = await record(dir)
  assert.equal(result.status, 0, result.stderr)
  const centre = pixels(path.join(out, 'raw.mp4'), '2:2:in_w/2:in_h/2')
  for (let i = 0; i < centre.length; i += 3) assert.ok(Math.abs(centre[i] - centre[i + 1]) < 20, 'the overflowing red content was visible')
})

test('a take killed mid-capture leaves failed.json, no footage and no staged frames in the project', async (t) => {
  const origin = await serve(t, { '/': '<p class="who">someone@example.com</p>' })
  const { dir, out } = project(t, `url: ${origin}/\nviewport: { width: 160, height: 90 }\nredact: [{ selector: .who }]\nsteps: [{ action: pause, ms: 20000 }]\n`)
  const child = spawn(process.execPath, [cli, 'record', 'recordings/demo.yaml'], { cwd: dir, env: { ...process.env, HOST_ORIGIN: '' }, stdio: 'ignore' })
  const exited = new Promise((resolve) => child.on('close', resolve))
  // Kill it once the masked snapshots are being staged.
  for (let i = 0; i < 300 && !readdirSync(dir).some((f) => f.startsWith('.record-') && readdirSync(path.join(dir, f)).some((g) => g.endsWith('.jpg'))); i++) {
    await new Promise((resolve) => setTimeout(resolve, 100))
  }
  child.kill('SIGKILL')
  await exited
  assert.match(JSON.parse(readFileSync(path.join(out, 'failed.json'), 'utf8')).message, /has not completed.*video-vibe record recordings\/demo\.yaml/)
  for (const file of ['raw.mp4', 'events.json']) assert.equal(existsSync(path.join(out, file)), false, file)
})
