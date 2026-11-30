#!/usr/bin/env node
// Runs beats/<beat>/record.mjs against the project's recording target and
// writes public/<beat>/footage.mp4 and events.json from Chrome's screencast.
import { execFileSync, spawn } from 'node:child_process'
import { createServer } from 'node:http'
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { chromium } from 'playwright'
import { getPlaywrightBrowserOptions } from './browser.mjs'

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

const beats = which === 'all' ? readdirSync(path.join(root, 'beats')).filter((b) => existsSync(path.join(root, 'beats', b, 'record.mjs'))) : [which]
const modules = await Promise.all(beats.map((beat) => import(path.join(root, 'beats', beat, 'record.mjs'))))
// A beat exporting `terminal = true` records a terminal page served here instead of the product, so it needs no origin.
if (!origin && modules.some((m) => !m.terminal)) throw new Error(`No host origin: set videoVibe.origin in ${path.join(root, 'package.json')} or HOST_ORIGIN in the environment`)
// Forced 2x density: the screencast then sends device pixels, so the page lays out at 1920x1080 and records at 4K.
// HEADED=1 shows the window to watch a take; the footage comes from Chrome's screencast either way.
// CDP_URL records in a Chrome that is already running (started with --remote-debugging-port): every take reuses
// its first window and tab, with that browser's own sign-ins, instead of launching a browser per run.
const attached = Boolean(process.env.CDP_URL)
const browser = attached
  ? await chromium.connectOverCDP(process.env.CDP_URL)
  : await chromium.launch({ ...getPlaywrightBrowserOptions(), headless: !process.env.HEADED, args: ['--force-device-scale-factor=2'], ignoreDefaultArgs: ['--enable-automation'] })
try {
  for (const [i, beat] of beats.entries()) await record(beat, modules[i])
} finally {
  await browser.close()
}

function projectOrigin(dir) {
  const file = path.join(dir, 'package.json')
  if (!existsSync(file)) return undefined
  return JSON.parse(readFileSync(file, 'utf8')).videoVibe?.origin
}

async function record(beat, { default: run, setup, terminal, viewport = size }) {
  const server = terminal ? createServer((_, response) => response.writeHead(200, { 'content-type': 'text/html' }).end(terminalPage)) : null
  if (server) await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  const home = server && `http://127.0.0.1:${server.address().port}`
  const phone = viewport.width < 600 // a beat recorded as the phone form: touch, the phone's density
  const { context, page, release } = attached ? await existingTab(viewport, phone) : await freshContext(viewport, phone)

  const out = path.join(root, 'public', beat)
  mkdirSync(out, { recursive: true })
  // A failed take must not leave the last good one looking current.
  for (const f of ['footage.mp4', 'events.json']) rmSync(path.join(out, f), { force: true })
  const shots = mkdtempSync(path.join(out, '.record-'))
  try {
    await capture(run, setup, viewport, context, page, shots, home)
    renameSync(path.join(shots, 'footage.mp4'), path.join(out, 'footage.mp4'))
    renameSync(path.join(shots, 'events.json'), path.join(out, 'events.json'))
  } finally {
    await release()
    server?.close()
    rmSync(shots, { recursive: true, force: true })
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

async function capture(run, setup, viewport, context, page, shots, home) {
  const cdp = await context.newCDPSession(page)
  const frames = [] // [file, seconds]
  cdp.on('Page.screencastFrame', ({ data, metadata, sessionId }) => {
    const file = path.join(shots, `${String(frames.length).padStart(6, '0')}.jpg`)
    writeFileSync(file, Buffer.from(data, 'base64'))
    frames.push([file, metadata.timestamp])
    cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {})
  })

  const events = []
  const t = () => Date.now() / 1000
  const pending = new Set() // requests in flight, for settle()
  page.on('request', (r) => pending.add(r))
  for (const done of ['requestfinished', 'requestfailed']) page.on(done, (r) => pending.delete(r))
  const act = {
    page,
    origin: home ?? origin,
    mark: (name) => events.push({ t: t(), name }),
    async click(locator, name) {
      const box = await locator.boundingBox()
      events.push({ t: t(), name: name ?? 'click', x: box.x + box.width / 2, y: box.y + box.height / 2 })
      await locator.click()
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
      events.push({ t: t(), name: name ?? 'sh', cmd })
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

  // A beat's setup(act) (sign-in, navigation, dismissing dialogs) runs before the screencast and the clock: it is not in the footage.
  if (home) await page.goto(home)
  if (setup) await setup(act)
  events.length = 0
  // The clock starts half a second after the first page loads: what came before is a blank page. After a setup, it starts now.
  let painted = setup || home ? t() : null
  page.once('load', () => { painted = t() + 0.5 })
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: viewport.width * 2, maxHeight: viewport.height * 2 })
  await run(act)
  await page.waitForTimeout(500)
  const end = Date.now() / 1000
  await cdp.send('Page.stopScreencast')

  if (!frames.length) throw new Error('Chrome returned no frames')
  // Frames from the one on screen as the clock starts; event times from the clock's start.
  const start = painted ?? frames[0][1]
  const first = Math.max(0, frames.findLastIndex(([, at]) => at <= start))
  frames.splice(0, first)
  frames[0][1] = start
  for (const e of events) e.t -= start

  // Chrome sends a frame only when the page changes: each frame lasts until the next one.
  const list = frames.map(([file, at], i) => `file '${path.basename(file)}'\nduration ${((frames[i + 1]?.[1] ?? end) - at).toFixed(4)}`)
  writeFileSync(path.join(shots, 'frames.txt'), list.join('\n') + `\nfile '${path.basename(frames.at(-1)[0])}'\n`)
  execFileSync('ffmpeg', ['-v', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(shots, 'frames.txt'),
    '-r', String(fps), '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2', '-pix_fmt', 'yuv420p', '-c:v', 'libx264', '-crf', '14', '-preset', 'slow', path.join(shots, 'footage.mp4')], { cwd: root, stdio: 'inherit' })
  writeFileSync(path.join(shots, 'events.json'), JSON.stringify({ duration: end - start, size: viewport, events }, null, 2))
  console.log(`${path.basename(path.dirname(shots))}: ${frames.length} frames, ${(end - start).toFixed(1)}s, ${events.length} events`)
}
