import assert from 'node:assert/strict'
import { execFileSync, spawn } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { test } from 'node:test'

const repo = fileURLToPath(new URL('../', import.meta.url))
const viewport = { width: 1280, height: 720 }
// A red button filling the page, so its centre is the viewport's centre. Clicking turns it green.
const page = `<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><body style="margin:0;background:#fff">
<button id="go" style="position:fixed;inset:0;width:100%;height:100%;border:0;background:#f00" onclick="this.style.background='#0f0'"></button>
</body>`

async function startServer() {
  const server = createServer((request, response) => response.writeHead(200, { 'content-type': 'text/html' }).end(page))
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  return { server, origin: `http://127.0.0.1:${server.address().port}` }
}

// A throwaway project directory with one beat. The beat writes the origin it was given to seen-origin.txt.
function makeProject(t, packageJson) {
  const project = mkdtempSync(path.join(tmpdir(), 'record-test-'))
  t.after(() => rmSync(project, { recursive: true, force: true }))
  mkdirSync(path.join(project, 'beats/demo'), { recursive: true })
  if (packageJson) writeFileSync(path.join(project, 'package.json'), JSON.stringify(packageJson))
  writeFileSync(path.join(project, 'beats/demo/record.mjs'), `
import { writeFileSync } from 'node:fs'
export const viewport = ${JSON.stringify(viewport)}
export default async function run(act) {
  writeFileSync(new URL('../../seen-origin.txt', import.meta.url), act.origin)
  await act.page.goto(act.origin)
  await act.wait(1000) // the clock starts 0.5s after load, so the click lands about 0.5s in
  await act.click(act.page.locator('#go'), 'press')
  act.mark('after-press')
  await act.wait(600)
}
`)
  return project
}

function record(project, env) {
  const environment = { ...process.env, ...env }
  if (!('HOST_ORIGIN' in env)) delete environment.HOST_ORIGIN
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, ['scripts/record.mjs', project, 'demo'], { cwd: repo, env: environment })
    let stdout = ''
    let stderr = ''
    child.stdout.on('data', (chunk) => (stdout += chunk))
    child.stderr.on('data', (chunk) => (stderr += chunk))
    child.on('error', reject)
    child.on('close', (status) => resolve({ status, stdout, stderr }))
  })
}

// The centre pixel of the decoded video at the given time, as [r, g, b].
function centrePixel(video, seconds) {
  const raw = execFileSync('ffmpeg', ['-v', 'error', '-ss', String(seconds), '-i', video, '-frames:v', '1',
    '-vf', 'crop=2:2:in_w/2:in_h/2', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'])
  return [...raw.subarray(0, 3)] // a 2x2 crop (chroma needs even sizes): the first pixel
}

test('record captures a click and a named mark from a local page into a decodable MP4', async (t) => {
  const { server, origin } = await startServer()
  t.after(() => server.close())
  const project = makeProject(t, { videoVibe: { origin } })

  const result = await record(project, {})
  assert.equal(result.status, 0, result.stderr)

  const out = path.join(project, 'public/demo')
  const { duration, size, events } = JSON.parse(readFileSync(path.join(out, 'events.json'), 'utf8'))
  assert.deepEqual(size, viewport)
  assert.deepEqual(events.map((e) => e.name), ['press', 'after-press'])
  const [press, mark] = events

  // Coordinates are the button's centre in CSS pixels; a mark has none.
  assert.equal(press.x, viewport.width / 2)
  assert.equal(press.y, viewport.height / 2)
  assert.equal('x' in mark, false)

  // Timing runs from the start of the clock (0.5s after load): the click came after the 1s wait, the mark right
  // after it, and everything falls inside the recording.
  assert.ok(press.t > 0, `click at ${press.t}`)
  assert.ok(mark.t >= press.t, `mark at ${mark.t}, click at ${press.t}`)
  assert.ok(duration > mark.t + 0.5, `duration ${duration}`)

  // The MP4 decodes: right size and length, and the button is red before the click and green after it.
  const video = path.join(out, 'footage.mp4')
  const probe = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries',
    'stream=codec_name,width,height:format=duration', '-of', 'json', video], { encoding: 'utf8' }))
  assert.equal(probe.streams[0].codec_name, 'h264')
  assert.ok(probe.streams[0].width > 0 && probe.streams[0].height > 0)
  assert.ok(Math.abs(Number(probe.format.duration) - duration) < 1, `video ${probe.format.duration}s, events ${duration}s`)

  const [r0, g0] = centrePixel(video, Math.max(0, press.t - 0.1))
  assert.ok(r0 > 200 && g0 < 60, `before the click: r=${r0} g=${g0}`)
  const [r1, g1] = centrePixel(video, mark.t + 0.4)
  assert.ok(g1 > 200 && r1 < 60, `after the click: r=${r1} g=${g1}`)
})

test('record refuses to launch a browser without an origin', async (t) => {
  const project = makeProject(t, { name: 'no-origin' })
  // If the browser were launched this path would fail with a different message.
  const result = await record(project, { CHROME_PATH: path.join(project, 'no-such-browser') })
  assert.notEqual(result.status, 0)
  assert.match(result.stderr, /origin/i)
  assert.match(result.stderr, /videoVibe\.origin/)
  assert.match(result.stderr, /HOST_ORIGIN/)
  assert.doesNotMatch(result.stderr, /no-such-browser/)
  assert.equal(existsSync(path.join(project, 'seen-origin.txt')), false)
  assert.equal(existsSync(path.join(project, 'public')), false)
})

test('HOST_ORIGIN overrides the origin in the project package.json', async (t) => {
  const { server, origin } = await startServer()
  t.after(() => server.close())
  // The project setting points at a port nothing listens on; only the override can work.
  const project = makeProject(t, { videoVibe: { origin: 'http://127.0.0.1:1' } })

  const result = await record(project, { HOST_ORIGIN: origin })
  assert.equal(result.status, 0, result.stderr)
  assert.equal(readFileSync(path.join(project, 'seen-origin.txt'), 'utf8'), origin)
  assert.ok(existsSync(path.join(project, 'public/demo/footage.mp4')))
})

test('CDP_URL records in a running Chrome, in its existing tab, and leaves it running', async (t) => {
  const { getChromeExecutable } = await import('../scripts/browser.mjs')
  const executable = getChromeExecutable()
  if (!executable) return t.skip('no installed Chrome')
  const { server, origin } = await startServer()
  t.after(() => server.close())
  const profile = mkdtempSync(path.join(tmpdir(), 'record-cdp-'))
  const port = 9300 + Math.floor(Math.random() * 600)
  const chrome = spawn(executable, [`--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--headless=new', '--no-first-run', 'about:blank'], { stdio: 'ignore' })
  t.after(async () => {
    const exited = new Promise((resolve) => chrome.once('exit', resolve))
    chrome.kill()
    await exited
    rmSync(profile, { recursive: true, force: true, maxRetries: 5 })
  })
  const cdp = `http://127.0.0.1:${port}`
  const tabs = async () => (await (await fetch(`${cdp}/json/list`)).json()).filter((x) => x.type === 'page')
  for (let i = 0; i < 50; i++) { try { await tabs(); break } catch { await new Promise((r) => setTimeout(r, 100)) } }
  const before = await tabs()

  const project = makeProject(t, { videoVibe: { origin } })
  const result = await record(project, { CDP_URL: cdp })
  assert.equal(result.status, 0, result.stderr)
  const { events } = JSON.parse(readFileSync(path.join(project, 'public/demo/events.json'), 'utf8'))
  assert.deepEqual(events.map((e) => e.name), ['press', 'after-press'])
  assert.ok(existsSync(path.join(project, 'public/demo/footage.mp4')))

  // Still running, with the same tab: the take opened no window of its own and closed nothing.
  const after = await tabs()
  assert.deepEqual(after.map((x) => x.id), before.map((x) => x.id))
  assert.equal(chrome.exitCode, null)
})

test('a failed take removes the previous take instead of leaving it looking current', async (t) => {
  const { server, origin } = await startServer()
  t.after(() => server.close())
  const project = makeProject(t, { videoVibe: { origin } })
  assert.equal((await record(project, {})).status, 0)
  const out = path.join(project, 'public/demo')
  assert.ok(existsSync(path.join(out, 'footage.mp4')))

  writeFileSync(path.join(project, 'beats/demo/record.mjs'), `export default async function run(act) { await act.page.goto(act.origin); throw new Error('boom') }`)
  const result = await record(project, {})
  assert.notEqual(result.status, 0)
  assert.equal(existsSync(path.join(out, 'footage.mp4')), false)
  assert.equal(existsSync(path.join(out, 'events.json')), false)
})

test('a beat setup runs before the clock: its click and waits are not in the footage or events', async (t) => {
  const { server, origin } = await startServer()
  t.after(() => server.close())
  const project = makeProject(t, { videoVibe: { origin } })
  writeFileSync(path.join(project, 'beats/demo/record.mjs'), `
export const viewport = ${JSON.stringify(viewport)}
export async function setup(act) {
  await act.page.goto(act.origin)
  await act.click(act.page.locator('#go'), 'setup-press') // turns the page green
  await act.wait(2500)
}
export default async function run(act) {
  await act.wait(800)
  act.mark('in-take')
  await act.wait(300)
}
`)
  const result = await record(project, {})
  assert.equal(result.status, 0, result.stderr)
  const out = path.join(project, 'public/demo')
  const { duration, events } = JSON.parse(readFileSync(path.join(out, 'events.json'), 'utf8'))
  assert.deepEqual(events.map((e) => e.name), ['in-take'])
  assert.ok(duration < 2.5, `duration ${duration} includes the setup`)
  const [r, g] = centrePixel(path.join(out, 'footage.mp4'), 0.1)
  assert.ok(g > 200 && r < 60, `first frame should already be green: r=${r} g=${g}`)
})

test('settle waits for in-flight requests and visible spinners before a mark', async (t) => {
  const slow = `<!doctype html><body><div id="s" aria-busy="true" class="spinner">loading</div><script>
    fetch('/slow').then(() => { setTimeout(() => document.getElementById('s').remove(), 300) })</script>`
  const server = createServer((request, response) => {
    if (request.url === '/slow') setTimeout(() => response.writeHead(200).end('ok'), 800)
    else response.writeHead(200, { 'content-type': 'text/html' }).end(slow)
  })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  t.after(() => server.close())
  const origin = `http://127.0.0.1:${server.address().port}`
  const project = makeProject(t, { videoVibe: { origin } })
  writeFileSync(path.join(project, 'beats/demo/record.mjs'), `
export const viewport = ${JSON.stringify(viewport)}
export default async function run(act) {
  await act.page.goto(act.origin)
  act.mark('before')
  await act.settle(undefined, { quiet: 200 })
  if (await act.page.locator('#s').count()) throw new Error('spinner still there after settle')
  act.mark('settled')
}
`)
  const result = await record(project, {})
  assert.equal(result.status, 0, result.stderr)
  const { events } = JSON.parse(readFileSync(path.join(project, 'public/demo/events.json'), 'utf8'))
  const [before, settled] = events
  assert.ok(settled.t - before.t > 0.9, `settled only ${settled.t - before.t}s after`)
})

test('a terminal beat records act.sh typing and output with marks, needing no origin', async (t) => {
  const project = makeProject(t, { name: 'terminal-only' })
  writeFileSync(path.join(project, 'beats/demo/record.mjs'), `
export const terminal = true
export const viewport = ${JSON.stringify(viewport)}
export default async function run(act) {
  const { code, output } = await act.sh('echo hello-term; sleep 0.3; echo err-line >&2; exit 3', { wait: 300 })
  if (code !== 3 || !output.includes('hello-term') || !output.includes('err-line')) throw new Error('bad result ' + code + output)
  if (!(await act.page.locator('#t').innerText()).includes('$ echo hello-term')) throw new Error('command not typed on the page')
  act.mark('done')
}
`)
  const result = await record(project, {})
  assert.equal(result.status, 0, result.stderr)
  const out = path.join(project, 'public/demo')
  const { events, duration } = JSON.parse(readFileSync(path.join(out, 'events.json'), 'utf8'))
  assert.deepEqual(events.map((e) => e.name), ['sh', 'done'])
  assert.equal(events[0].cmd, 'echo hello-term; sleep 0.3; echo err-line >&2; exit 3')
  assert.ok(events[0].t > 0.5 && events[1].t > events[0].t + 0.3 && duration > events[1].t)
  assert.ok(existsSync(path.join(out, 'footage.mp4')))
})
