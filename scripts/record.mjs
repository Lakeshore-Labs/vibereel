#!/usr/bin/env node
// Runs beats/<beat>/record.mjs against the project's recording target and
// writes public/<beat>/footage.mp4 and events.json from Playwright's page.screencast.
import { execFileSync, spawn } from 'node:child_process'
import { createServer } from 'node:http'
import { randomUUID } from 'node:crypto'
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright'
import { getPlaywrightBrowserOptions } from './browser.mjs'

// These diagnostics use only recorder-defined text and are safe to display on a redacted take.
class RecordingHint extends Error {}

const [project, which = 'all'] = process.argv.slice(2)
if (!project) throw new Error('Usage: record <project directory> [beat|all]')
const root = path.resolve(project)
const origin = process.env.HOST_ORIGIN || projectOrigin(root)
const size = { width: 1920, height: 1080 }
const fps = 60

// The terminal page: output is appended by act.sh, which streams a command's output into it. Static cursor, so the
// screencast only sends frames when something is typed or printed.
const terminalPage = `<!doctype html><meta charset="utf-8"><body style="margin:0;padding:48px;background:#0d1117;color:#e6edf3;font:30px/1.45 ui-monospace,Menlo,monospace">
<pre id="t" style="margin:0;white-space:pre-wrap;word-break:break-all"><span id="c" style="background:#e6edf3"> </span></pre>
<script>window.term = { write(s) { document.getElementById('c').before(s); scrollTo(0, document.body.scrollHeight) } }</script>`

if (which === '.' || which === '..' || !which || /[\\/]/.test(which)) throw new Error('Choose a single beat directory name.')
const beats = which === 'all' ? readdirSync(path.join(root, 'beats')).filter((b) => existsSync(path.join(root, 'beats', b, 'record.mjs'))) : [which]
// An attached browser keeps its tab and sign-ins. Launch lazily so a startup failure is associated with its beat.
const attached = Boolean(process.env.CDP_URL)
let browser
let attempt
try {
  const takes = []
  for (const beat of beats) {
    attempt = { beat, out: path.join(root, 'public', beat), stage: 'finding the beat', redacted: false }
    const script = path.join(root, 'beats', beat, 'record.mjs')
    if (!existsSync(script)) throw new Error(`Beat "${beat}" has no beats/${beat}/record.mjs to record.`)
    attempt.stage = 'loading the beat'
    attempt.scene = await import(pathToFileURL(script))
    if (!origin && !attempt.scene.terminal) {
      attempt.stage = 'checking the origin'
      throw new Error(`No host origin: set videoVibe.origin in ${path.join(root, 'package.json')} or HOST_ORIGIN in the environment`)
    }
    takes.push(attempt)
  }
  for (attempt of takes) {
    attempt.stage = 'starting Chrome'
    browser ??= attached
      ? await chromium.connectOverCDP(process.env.CDP_URL)
      : await chromium.launch({ ...getPlaywrightBrowserOptions(), headless: !process.env.HEADED, args: ['--force-device-scale-factor=2'], ignoreDefaultArgs: ['--enable-automation'] })
    await record(attempt)
    rmSync(path.join(attempt.out, 'failed.json'), { force: true })
  }
} catch (error) {
  const { beat, out, stage, redacted } = attempt
  // A configuration error before a first attempt leaves public/ alone. Invalidate any existing recording.
  if (stage !== 'finding the beat' && (stage !== 'checking the origin' || existsSync(out))) {
    mkdirSync(out, { recursive: true })
    for (const f of ['footage.mp4', 'events.json']) rmSync(path.join(out, f), { force: true })
    writeTakeMarker(out, `failed while ${stage}`)
  }
  const detail = redacted && !(error instanceof RecordingHint)
    ? 'Check the redaction targets and beat actions. Sensitive page details were omitted.'
    : error?.message ?? String(error)
  console.error(`${beat}: ${stage}: ${detail}`)
  process.exitCode = 1
} finally {
  await browser?.close()
}

// public/ may be served: keep selectors, command lines and application data out of the marker.
function writeTakeMarker(out, detail) {
  const beat = path.basename(out)
  const arg = /^[\w.-]+$/.test(beat) ? beat : "'" + beat.replaceAll("'", "'\\''") + "'"
  const message = `Recording "${beat}" ${detail}. Check the recorder output and rerun video-vibe record . ${arg}.`
  writeFileSync(path.join(out, 'failed.json'), JSON.stringify({ message }, null, 2))
}

function projectOrigin(dir) {
  const file = path.join(dir, 'package.json')
  if (!existsSync(file)) return undefined
  return JSON.parse(readFileSync(file, 'utf8')).videoVibe?.origin
}

async function record(attempt) {
  const { scene, out } = attempt
  const { terminal, viewport = size } = scene
  const server = terminal ? createServer((_, response) => response.writeHead(200, { 'content-type': 'text/html' }).end(terminalPage)) : null
  mkdirSync(out, { recursive: true })
  writeTakeMarker(out, 'has not completed')
  for (const f of ['footage.mp4', 'events.json']) rmSync(path.join(out, f), { force: true })
  // Staging frames can include private application content and must never be served from public/.
  const shots = mkdtempSync(path.join(root, '.record-'))
  let tab
  try {
    if (server) await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
    const home = server && `http://127.0.0.1:${server.address().port}`
    const phone = viewport.width < 600
    attempt.stage = 'opening the recording page'
    tab = attached ? await existingTab(viewport, phone) : await freshContext(viewport, phone)
    const summary = await capture(scene, viewport, tab, shots, home, attempt)
    renameSync(path.join(shots, 'footage.mp4'), path.join(out, 'footage.mp4'))
    renameSync(path.join(shots, 'events.json'), path.join(out, 'events.json'))
    console.log(`${path.basename(out)}: ${summary}`)
  } finally {
    try { await tab?.release() } finally {
      server?.close()
      rmSync(shots, { recursive: true, force: true })
    }
  }
}

async function freshContext(viewport, phone) {
  const context = await browser.newContext({ storageState: process.env.PLAYWRIGHT_STORAGE_STATE, viewport, deviceScaleFactor: 2, isMobile: phone, hasTouch: phone })
  return { context, page: await context.newPage(), release: () => context.close() }
}

// The running browser's first tab, sized like a fresh context for the take and given back as it was. Its window and
// sign-ins stay; PLAYWRIGHT_STORAGE_STATE, if set, adds its cookies.
async function existingTab(viewport, phone) {
  const context = browser.contexts()[0]
  const page = context.pages()[0] ?? await context.newPage()
  if (process.env.PLAYWRIGHT_STORAGE_STATE) await context.addCookies(JSON.parse(readFileSync(process.env.PLAYWRIGHT_STORAGE_STATE, 'utf8')).cookies ?? [])
  const cdp = await context.newCDPSession(page)
  await cdp.send('Emulation.setDeviceMetricsOverride', { ...viewport, deviceScaleFactor: 2, mobile: phone })
  if (phone) await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true })
  return {
    context, page, release: async () => {
      await cdp.send('Emulation.clearDeviceMetricsOverride').catch(() => {})
      if (phone) await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: false }).catch(() => {})
      await cdp.detach().catch(() => {})
    },
  }
}

// Keep row text and identity inside the page. A re-render of the same rows must not satisfy a wait.
async function waitForNew(locator, triggerOrOptions, options = {}) {
  const trigger = typeof triggerOrOptions === 'function' ? triggerOrOptions : undefined
  const { timeout = 15000, key = 'id' } = trigger ? options : triggerOrOptions ?? options
  if (!Number.isFinite(timeout) || timeout < 0) throw new RecordingHint('waitForNew: timeout must be a nonnegative number of milliseconds')
  if (typeof key !== 'string' || !key) throw new RecordingHint('waitForNew: key must name the attribute identifying a row')
  const token = `video-vibe-${randomUUID()}`
  const check = previous => locator.evaluateAll((nodes, { token, key, previous }) => {
    const signatures = nodes.map(node => JSON.stringify([node.getAttribute(key), node.textContent]))
    const counts = new Map()
    for (const value of signatures) counts.set(value, (counts.get(value) ?? 0) + 1)
    if (!previous) {
      window[token] = new WeakMap(nodes.map((node, i) => [node, signatures[i]]))
      return [...counts]
    }
    const prior = new Map(previous)
    return signatures.findIndex((value, i) =>
      counts.get(value) > (prior.get(value) ?? 0) && window[token]?.get(nodes[i]) !== value)
  }, { token, key, previous })
  const baseline = await check(null)
  try {
    await trigger?.()
    const deadline = Date.now() + timeout
    do {
      const index = await check(baseline)
      if (index >= 0) return locator.nth(index)
      await new Promise(resolve => setTimeout(resolve, Math.min(50, Math.max(0, deadline - Date.now()))))
    } while (Date.now() < deadline)
    throw new RecordingHint(`waitForNew: no new or changed match after ${timeout}ms. Check the triggering action or use a stable row ID attribute as key.`)
  } finally {
    await locator.evaluateAll((_, token) => { delete window[token] }, token).catch(() => {})
  }
}

async function capture({ default: run, setup, expect }, viewport, { page }, shots, home, attempt) {
  const events = []
  const t = () => Date.now() / 1000
  const masks = []
  let recording = false
  let firstMark
  const pending = new Set() // requests in flight, for settle()
  page.on('request', (r) => pending.add(r))
  for (const done of ['requestfinished', 'requestfailed']) page.on(done, (r) => pending.delete(r))
  const act = {
    page,
    origin: home ?? origin,
    mark(name) {
      const at = t()
      if (recording) firstMark ??= at
      events.push({ t: at, type: 'mark', name })
    },
    waitForNew,
    async redact(locator) {
      attempt.redacted = true
      if (recording) throw new RecordingHint('Declare redact(locator) in setup or expect before capture begins.')
      if (locator.page() !== page) throw new RecordingHint('redact: choose a locator on the recording page')
      masks.push(locator)
      if (!await locator.count()) throw new RecordingHint('redact: the locator matched nothing; prepare the page in setup first')
    },
    async click(locator, name) {
      try {
        const box = await locator.boundingBox()
        if (!box) throw new Error('click: the target is hidden; wait for it to become visible')
        events.push({ t: t(), name: name ?? 'click', x: box.x + box.width / 2, y: box.y + box.height / 2 })
        await locator.click()
      } catch (error) {
        if (!error.message.includes('strict mode violation')) throw error
        const matches = masks.length
          ? await locator.evaluateAll(nodes => nodes.slice(0, 3).map((node, index) => `${index + 1}) <${node.localName}> (redacted take)`))
          : error.message.split('\n').filter(line => /^\s*\d+\)/.test(line)).slice(0, 3)
        throw new RecordingHint(['click matched multiple elements.', ...matches, 'Narrow the locator, or use locator.first() when the first match is intended.'].join('\n'))
      }
    },
    async type(locator, text, name) {
      await act.click(locator, name ?? 'type')
      await locator.pressSequentially(text, { delay: 45 })
    },
    wait: (ms) => page.waitForTimeout(ms),
    // Terminal beats: types `cmd` at the prompt, runs it with `sh -c` (in `cwd`, default the film directory), streams its
    // output into the page, then holds `wait` ms. Logs a `sh` event (or `name`) when Enter is pressed. Returns { code, output }.
    // ponytail: a piped child, not a PTY, so no colours, progress bars or interactive programs; node-pty would add a
    // native dependency. Output is plain text with ANSI codes stripped.
    async sh(cmd, { wait = 800, cwd = root, name } = {}) {
      const write = (text) => page.evaluate((s) => window.term.write(s), text)
      await write('$ ')
      for (const ch of cmd) { await write(ch); await page.waitForTimeout(45) }
      await page.waitForTimeout(300)
      events.push({ t: t(), type: 'sh', name: name ?? 'sh', ...(masks.length ? {} : { cmd }) })
      await write('\n')
      let output = ''
      let queue = Promise.resolve()
      const child = spawn('sh', ['-c', cmd], { cwd, stdio: ['ignore', 'pipe', 'pipe'] })
      for (const stream of [child.stdout, child.stderr]) stream.on('data', (chunk) => {
        const text = String(chunk).replace(/\x1b\[[0-9;?]*[A-Za-z]/g, '').replace(/\r(?!\n)/g, '')
        output += text
        queue = queue.then(() => write(text))
      })
      const code = await new Promise((resolve) => child.on('close', resolve))
      await queue
      await page.waitForTimeout(wait)
      return { code, output }
    },
    // Waits until no request has been in flight for `quiet` ms and nothing in `target` (default: the page) is a visible
    // spinner or [aria-busy=true]. Call it before a mark so the mark never shows a loading state.
    // ponytail: a request that never ends (SSE, long poll) times out after 15s; there is no URL filter yet.
    async settle(target, { quiet = 500, timeout = 15000 } = {}) {
      const scope = target ?? page.locator('body')
      const busy = '[aria-busy="true"], [role="progressbar"], [class*="spinner" i], .animate-spin'
      const deadline = Date.now() + timeout
      let idleSince = Date.now()
      while (Date.now() < deadline) {
        const loading = pending.size || await scope.locator(busy).filter({ visible: true }).count() || await scope.and(page.locator('[aria-busy="true"]')).count()
        if (loading) idleSince = Date.now()
        else if (Date.now() - idleSince >= quiet) return
        await page.waitForTimeout(50)
      }
      throw new Error(`settle: still loading after ${timeout}ms`)
    },
  }

  attempt.stage = 'preparing the page in setup'
  if (home) await page.goto(home)
  if (setup) await setup(act)
  attempt.stage = 'checking the precondition in expect'
  if (expect && await expect(act) === false) throw new Error('expect returned false; check that the storyboard data is present')
  events.length = 0
  attempt.stage = 'capturing the beat'
  recording = true
  // The clock starts now on a prepared page, or half a second after the first load. A later navigation does not reset it.
  let painted = setup || expect || home ? t() : null
  // Chrome may coalesce a navigation's first paint into a later interaction and send the screencast nothing for a
  // static page, so the take would open on its next change. After load, screenshots make it present a frame until one
  // arrives (up to a second). Masked takes take their own snapshots.
  const stamps = [] // screencast frame times
  let kick
  const onLoad = () => {
    const loaded = t()
    painted = loaded + 0.5
    if (masks.length) return
    kick = (async () => {
      for (let i = 0; i < 20 && !stamps.some((s) => s >= loaded); i++) {
        await page.screenshot({ type: 'jpeg', quality: 1 }).catch(() => {})
        await new Promise((resolve) => setTimeout(resolve, 50))
      }
    })()
  }
  if (painted === null) page.once('load', onLoad)
  let end
  const actions = async () => {
    await run(act)
    await page.waitForTimeout(500)
    await kick
    end = t()
  }
  // Masked takes are snapshots, each masked inside Chrome; the rest is Playwright's screencast, a WebM at 60 fps.
  const take = masks.length ? await captureMasked(page, masks, actions, shots) : await captureScreencast(page, viewport, actions, shots, stamps)
  page.off('load', onLoad)
  attempt.stage = 'encoding the footage'
  // Footage from the picture on screen as the clock starts; event times from the clock's start.
  const start = Math.min(painted ?? take.first, events[0]?.t ?? end, end - 1 / fps)
  for (const e of events) e.t -= start
  // The fps filter repeats the frame on screen at `start` (or the first frame, if it came later) and fills the
  // timeline at a constant 60 fps up to `end`.
  execFileSync('ffmpeg', ['-v', 'error', ...take.input, '-vf', `fps=${fps}:start_time=${(start - take.zero).toFixed(4)},setpts=PTS-STARTPTS,scale=trunc(iw/2)*2:trunc(ih/2)*2`,
    '-t', (end - start).toFixed(4), '-pix_fmt', 'yuv420p', '-c:v', 'libx264', '-crf', '14', '-preset', 'slow', path.join(shots, 'footage.mp4')], { cwd: shots, stdio: 'inherit' })
  writeFileSync(path.join(shots, 'events.json'), JSON.stringify({ duration: end - start, cutIn: firstMark === undefined ? 0 : Math.max(0, firstMark - start), size: viewport, events }, null, 2))
  return `${take.frames} frames, ${(end - start).toFixed(1)}s, ${events.length} events`
}

// Playwright's screencast records the take to a constant-rate WebM that starts at the first frame Chrome presented, so
// that frame's onFrame timestamp (ms since the epoch, as the recorder's clock) is the WebM's t = 0.
async function captureScreencast(page, viewport, actions, shots, stamps) {
  const file = path.join(shots, 'take.webm')
  await page.screencast.start({ path: file, size: { width: viewport.width * 2, height: viewport.height * 2 }, fps, quality: 92,
    onFrame: ({ timestamp }) => { stamps.push(timestamp / 1000) } })
  try {
    await actions()
  } finally {
    await page.screencast.stop()
  }
  if (!stamps.length) throw new Error('Chrome returned no frames')
  return { input: ['-i', file], zero: stamps[0], first: stamps[0], frames: stamps.length }
}

// Snapshots can't come from the screencast, which has no masks: each is a page.screenshot masked inside Chrome.
// Returns them as an ffmpeg concat list, each frame lasting until the next.
async function captureMasked(page, masks, actions, shots) {
  const frames = [] // [file, seconds]
  const saveFrame = (data, at) => {
    const file = `${String(frames.length).padStart(6, '0')}.jpg`
    writeFileSync(path.join(shots, file), data)
    frames.push([file, at])
  }
  // Playwright applies each locator mask inside Chrome for each snapshot, including re-rendered elements.
  // Never subscribe to the raw screencast for these takes. A changed/missing mask discards the snapshot.
  const attribute = `data-video-vibe-${randomUUID()}`
  const positions = mark => Promise.all(masks.map(locator => locator.evaluateAll((nodes, { mark, attribute }) => {
    // Ignore temporary screenshot styles outside the app body. If app DOM changes mid-snapshot, even a match
    // which appears and disappears before the second read must invalidate that frame.
    let state = window[attribute]
    if (!state) {
      const invalidate = records => {
        if (records.some(record => record.attributeName !== attribute)) state.revision++
      }
      state = { revision: 0, invalidate, observer: new MutationObserver(invalidate) }
      window[attribute] = state
      if (document.body) state.observer.observe(document.body, { subtree: true, attributes: true, childList: true, characterData: true })
    }
    for (const node of nodes) {
      if (mark && !node.hasAttribute(attribute)) node.setAttribute(attribute, '')
    }
    state.invalidate(state.observer.takeRecords())
    return nodes.map(node => {
      const { x, y, width, height } = node.getBoundingClientRect()
      return [state.revision, node.hasAttribute(attribute), performance.timeOrigin, x, y, width, height]
    })
  }, { mark, attribute })))
  const snapshot = async () => {
    const before = await positions(true)
    if (before.some(boxes => !boxes.length)) throw new RecordingHint('A redaction target disappeared; mask a persistent container.')
    const at = Date.now() / 1000
    // Also suppress the source subtree: overflowing descendants and top-layer content can paint outside a box.
    const style = `[${attribute}], [${attribute}] * { opacity: 0 !important; transition: none !important; }`
    const data = await page.screenshot({ type: 'jpeg', quality: 92, mask: masks, maskColor: '#000000', style, caret: 'initial', timeout: 15000 })
    if (JSON.stringify(before) === JSON.stringify(await positions(false))) saveFrame(data, at)
  }
  try {
    await snapshot()
    let stopped = false
    const captureFrames = async () => {
      while (!stopped) await snapshot()
    }
    const loop = captureFrames().then(() => null, error => error)
    try {
      await actions()
    } finally {
      stopped = true
      const error = await loop
      if (error) throw error
    }
  } finally {
    await Promise.all(page.frames().map(frame => frame.locator(`[${attribute}]`).evaluateAll((nodes, attr) => {
      window[attr]?.observer.disconnect()
      delete window[attr]
      for (const node of nodes) node.removeAttribute(attr)
    }, attribute).catch(() => {})))
  }
  if (!frames.length) throw new Error('Chrome returned no frames')
  // The last frame holds past the end; the encode's -t trims it to the take's length, so a late final frame never shortens the footage.
  const list = frames.map(([file, at], i) => `file '${file}'\nduration ${((frames[i + 1]?.[1] ?? at + 3600) - at).toFixed(4)}`)
  writeFileSync(path.join(shots, 'frames.txt'), list.join('\n') + `\nfile '${frames.at(-1)[0]}'\n`)
  return { input: ['-f', 'concat', '-safe', '0', '-i', 'frames.txt'], zero: frames[0][1], first: frames[0][1], frames: frames.length }
}
