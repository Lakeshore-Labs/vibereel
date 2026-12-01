// The recorder: Playwright drives Chrome through a take and page.screencast captures it, then FFmpeg encodes the
// footage at a constant 60 fps and events.json gets every mark, click and step on the footage's clock. A take is a
// recording file (recordings/<name>.yaml, webreel steps run by ./steps; footage in .video-vibe/captures/<name>/raw.mp4)
// or an older film's beats/<id>/record.mjs module (public/<id>/footage.mp4).
// A take with redactions is captured as screenshots masked inside Chrome instead, because the screencast cannot mask.
import { execFileSync, spawn } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { createServer, type Server } from 'node:http'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { stripVTControlCharacters } from 'node:util'
import { chromium, type Browser, type BrowserContext, type Locator, type Page } from 'playwright'
import { z } from 'zod'
import { getPlaywrightBrowserOptions } from '../../scripts/browser.mjs'
import type { ExpectResult, RecordedEvent as Event } from '../artifacts'
import { authDir, captureFiles, generatedDir } from '../artifacts'
import { configSchema } from '../config'
import { messageOf, projectId, readConfig } from './load'
import { readRecording, stepsScene } from './steps'

// These diagnostics use only recorder-defined text and are safe to display on a redacted take.
class RecordingHint extends Error {}

// Best-effort cleanup and nudges: the page, frame or CDP session may already be gone, and that is fine.
const ignore = () => undefined

const defaultSize = { width: 1920, height: 1080 }
const fps = 60

// The terminal page: output is appended by act.sh, which streams a command's output into it. Static cursor, so the
// screencast only sends frames when something is typed or printed.
const terminalPage = `<!doctype html><meta charset="utf-8"><body style="margin:0;padding:48px;background:#0d1117;color:#e6edf3;font:30px/1.45 ui-monospace,Menlo,monospace">
<pre id="t" style="margin:0;white-space:pre-wrap;word-break:break-all"><span id="c" style="background:#e6edf3"> </span></pre>
<script>window.term = { write(s) { document.getElementById('c').before(s); scrollTo(0, document.body.scrollHeight) } }</script>`

type Viewport = { width: number; height: number }

// What a take's actions get: the page, and helpers that log on the footage's clock.
export type Act = {
  page: Page
  origin: string | undefined
  mark: (name: string) => void
  log: (event: Omit<Event, 't'> & { t?: number }) => Event
  now: () => number
  waitForNew: typeof waitForNew
  redact: (locator: Locator) => Promise<void>
  click: (locator: Locator, name?: string) => Promise<void>
  type: (locator: Locator, text: string, name?: string) => Promise<void>
  wait: (ms: number) => Promise<void>
  sh: (cmd: string, options?: { wait?: number; cwd?: string; name?: string }) => Promise<{ code: number | null; output: string }>
  settle: (target?: Locator, options?: { quiet?: number; timeout?: number }) => Promise<void>
  expectResults: ExpectResult[]
}

// A take: what to open and what to do. `run` acts while the screencast runs; `setup` and `expect` run before it.
export type Scene = {
  run: (act: Act) => unknown
  setup?: ((act: Act) => unknown) | undefined
  expect?: ((act: Act) => unknown) | undefined
  terminal?: boolean | undefined
  viewport?: Viewport | undefined
}

// `out`: the directory for `video` (the footage's file name), events.json and, if the take fails, failed.json.
// `retry`: the command that records it again. `storageState`: the Playwright sign-in it starts with, if not the run's.
type Take = { id: string; out: string; video: string; retry: string; scene: Scene; storageState?: string | undefined }
type Attempt = { take: Take; stage: string; redacted: boolean }
type RecordOptions = { root: string; origin: string | undefined; cdpUrl?: string | undefined; headed?: boolean | undefined; storageState?: string | undefined }

// Records each take in turn into its out directory. A failed take leaves failed.json and no footage.
async function recordTakes(takes: Take[], options: RecordOptions): Promise<boolean> {
  const attached = Boolean(options.cdpUrl)
  let browser: Browser | undefined
  let attempt: Attempt | undefined
  try {
    for (const take of takes) {
      attempt = { take, stage: 'starting Chrome', redacted: false }
      browser ??= options.cdpUrl
        ? await chromium.connectOverCDP(options.cdpUrl)
        : await chromium.launch({ ...getPlaywrightBrowserOptions(), headless: !options.headed, args: ['--force-device-scale-factor=2'], ignoreDefaultArgs: ['--enable-automation'] })
      await record(take, browser, attached, options, attempt)
      rmSync(path.join(take.out, 'failed.json'), { force: true })
    }
    return true
  } catch (error) {
    if (!attempt) throw error
    const { take, stage, redacted } = attempt
    removeTake(take)
    writeTakeMarker(take, `failed while ${stage}`)
    const detail = redacted && !(error instanceof RecordingHint)
      ? 'Check the redaction targets and beat actions. Sensitive page details were omitted.'
      : messageOf(error)
    console.error(`${take.id}: ${stage}: ${detail}`)
    return false
  } finally {
    await browser?.close()
  }
}

// The take's directory may be served: keep selectors, command lines and application data out of the marker.
function writeTakeMarker(take: Take, detail: string) {
  mkdirSync(take.out, { recursive: true })
  const message = `Recording "${take.id}" ${detail}. Check the recorder output and rerun ${take.retry}.`
  writeFileSync(path.join(take.out, 'failed.json'), JSON.stringify({ message }, null, 2))
}

const removeTake = (take: Take) => { for (const f of [take.video, 'events.json']) rmSync(path.join(take.out, f), { force: true }) }

type Tab = { context: BrowserContext; page: Page; release: () => Promise<void> }

async function record(take: Take, browser: Browser, attached: boolean, options: RecordOptions, attempt: Attempt) {
  const { scene, out } = take
  const viewport = scene.viewport ?? defaultSize
  let server: Server | undefined
  if (scene.terminal) server = createServer((_, response) => { response.writeHead(200, { 'content-type': 'text/html' }).end(terminalPage) })
  writeTakeMarker(take, 'has not completed')
  removeTake(take)
  // Staging frames can include private application content and must never be served from public/.
  const shots = mkdtempSync(path.join(options.root, '.record-'))
  let tab: Tab | undefined
  try {
    let home: string | undefined
    if (server) {
      const listening = server
      await new Promise<void>((resolve) => listening.listen(0, '127.0.0.1', resolve))
      const address = listening.address()
      if (!address || typeof address === 'string') throw new Error('The terminal page server has no port')
      home = `http://127.0.0.1:${address.port}`
    }
    const phone = viewport.width < 600
    attempt.stage = 'opening the recording page'
    const storageState = take.storageState ?? options.storageState
    tab = attached ? await existingTab(browser, viewport, phone, storageState) : await freshContext(browser, viewport, phone, storageState)
    const summary = await capture(scene, viewport, tab.page, shots, home, attempt, options)
    renameSync(path.join(shots, 'footage.mp4'), path.join(out, take.video))
    renameSync(path.join(shots, 'events.json'), path.join(out, 'events.json'))
    console.log(`${take.id}: ${summary}`)
  } finally {
    try { await tab?.release() } finally {
      server?.close()
      rmSync(shots, { recursive: true, force: true })
    }
  }
}

async function freshContext(browser: Browser, viewport: Viewport, phone: boolean, storageState: string | undefined): Promise<Tab> {
  const context = await browser.newContext({ ...(storageState ? { storageState } : {}), viewport, deviceScaleFactor: 2, isMobile: phone, hasTouch: phone })
  return { context, page: await context.newPage(), release: () => context.close() }
}

// A Playwright storage-state file's cookies, as BrowserContext.addCookies takes them.
const cookiesFile = z.object({
  cookies: z.array(z.object({
    name: z.string(), value: z.string(), url: z.string().exactOptional(), domain: z.string().exactOptional(), path: z.string().exactOptional(),
    expires: z.number().exactOptional(), httpOnly: z.boolean().exactOptional(), secure: z.boolean().exactOptional(),
    sameSite: z.enum(['Strict', 'Lax', 'None']).exactOptional(), partitionKey: z.string().exactOptional(),
  })).exactOptional(),
})

// The running browser's first tab, sized like a fresh context for the take and given back as it was. Its window and
// sign-ins stay; PLAYWRIGHT_STORAGE_STATE, if set, adds its cookies.
async function existingTab(browser: Browser, viewport: Viewport, phone: boolean, storageState: string | undefined): Promise<Tab> {
  const context = browser.contexts()[0] ?? await browser.newContext()
  const page = context.pages()[0] ?? await context.newPage()
  if (storageState) {
    const { cookies = [] } = cookiesFile.parse(JSON.parse(readFileSync(storageState, 'utf8')))
    await context.addCookies(cookies)
  }
  const cdp = await context.newCDPSession(page)
  await cdp.send('Emulation.setDeviceMetricsOverride', { ...viewport, deviceScaleFactor: 2, mobile: phone })
  if (phone) await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true })
  return {
    context, page, release: async () => {
      await cdp.send('Emulation.clearDeviceMetricsOverride').catch(ignore)
      if (phone) await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: false }).catch(ignore)
      await cdp.detach().catch(ignore)
    },
  }
}

// Keep row text and identity inside the page. A re-render of the same rows must not satisfy a wait.
async function waitForNew(locator: Locator, triggerOrOptions?: (() => Promise<unknown>) | { timeout?: number; key?: string }, options: { timeout?: number; key?: string } = {}) {
  const trigger = typeof triggerOrOptions === 'function' ? triggerOrOptions : undefined
  const { timeout = 15000, key = 'id' } = trigger ? options : (typeof triggerOrOptions === 'object' ? triggerOrOptions : options)
  if (!Number.isFinite(timeout) || timeout < 0) throw new RecordingHint('waitForNew: timeout must be a nonnegative number of milliseconds')
  if (typeof key !== 'string' || !key) throw new RecordingHint('waitForNew: key must name the attribute identifying a row')
  const token = `video-vibe-${randomUUID()}`
  type Counts = [string, number][]
  const check = (previous: Counts | null) => locator.evaluateAll((nodes, { token, key, previous }) => {
    const seen: unknown = Reflect.get(window, token)
    const signed = nodes.map((node) => [node, JSON.stringify([node.getAttribute(key), node.textContent])] as const)
    const counts = new Map<string, number>()
    for (const [, value] of signed) counts.set(value, (counts.get(value) ?? 0) + 1)
    if (!previous) {
      Reflect.set(window, token, new WeakMap(signed))
      return [...counts]
    }
    const prior = new Map(previous)
    return signed.findIndex(([node, value]) => (counts.get(value) ?? 0) > (prior.get(value) ?? 0) && !(seen instanceof WeakMap && seen.get(node) === value))
  }, { token, key, previous })
  const baseline = await check(null)
  if (!Array.isArray(baseline)) throw new Error('waitForNew: no baseline')
  try {
    await trigger?.()
    const deadline = Date.now() + timeout
    do {
      const index = await check(baseline)
      if (typeof index === 'number' && index >= 0) return locator.nth(index)
      await new Promise((resolve) => setTimeout(resolve, Math.min(50, Math.max(0, deadline - Date.now()))))
    } while (Date.now() < deadline)
    throw new RecordingHint(`waitForNew: no new or changed match after ${timeout}ms. Check the triggering action or use a stable row ID attribute as key.`)
  } finally {
    await locator.evaluateAll((_, token) => { Reflect.deleteProperty(window, token) }, token).catch(ignore)
  }
}

type Captured = { input: string[]; zero: number; first: number; frames: number }

async function capture(scene: Scene, viewport: Viewport, page: Page, shots: string, home: string | undefined, attempt: Attempt, options: RecordOptions) {
  const events: Event[] = []
  const expectResults: ExpectResult[] = []
  const t = () => Date.now() / 1000
  const masks: Locator[] = []
  let recording = false
  let firstMark: number | undefined
  const pending = new Set<unknown>() // requests in flight, for settle()
  page.on('request', (r) => pending.add(r))
  page.on('requestfinished', (r) => pending.delete(r))
  page.on('requestfailed', (r) => pending.delete(r))
  const act: Act = {
    page,
    origin: home ?? options.origin,
    now: t,
    expectResults,
    mark(name) {
      const at = t()
      if (recording) firstMark ??= at
      events.push({ t: at, type: 'mark', name })
    },
    log(event) {
      const logged: Event = { ...event, t: event.t ?? t() }
      if (recording && event.type === 'step' && event.name && !/^step-\d+$/.test(event.name)) firstMark ??= logged.t
      events.push(logged)
      return logged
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
        const message = messageOf(error)
        if (!message.includes('strict mode violation')) throw error
        const matches = masks.length
          ? await locator.evaluateAll((nodes) => nodes.slice(0, 3).map((node, index) => `${index + 1}) <${node.localName}> (redacted take)`))
          : message.split('\n').filter((line) => /^\s*\d+\)/.test(line)).slice(0, 3)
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
    // A piped child, not a PTY: no colours, progress bars or interactive programs. For those, record a VHS tape.
    async sh(cmd, { wait = 800, cwd = options.root, name } = {}) {
      const write = (text: string) => page.evaluate((s) => {
        const term: unknown = Reflect.get(window, 'term')
        const write: unknown = term && typeof term === 'object' ? Reflect.get(term, 'write') : undefined
        if (typeof write === 'function') Reflect.apply(write, term, [s])
      }, text)
      await write('$ ')
      for (const ch of cmd) { await write(ch); await page.waitForTimeout(45) }
      await page.waitForTimeout(300)
      events.push({ t: t(), type: 'sh', name: name ?? 'sh', ...(masks.length ? {} : { cmd }) })
      await write('\n')
      let output = ''
      let queue = Promise.resolve()
      const child = spawn('sh', ['-c', cmd], { cwd, stdio: ['ignore', 'pipe', 'pipe'] })
      for (const stream of [child.stdout, child.stderr]) stream.on('data', (chunk) => {
        const text = stripVTControlCharacters(String(chunk)).replace(/\r(?!\n)/g, '')
        output += text
        queue = queue.then(() => write(text))
      })
      const code = await new Promise<number | null>((resolve) => child.on('close', resolve))
      await queue
      await page.waitForTimeout(wait)
      return { code, output }
    },
    // Waits until no request has been in flight for `quiet` ms and nothing in `target` (default: the page) is a visible
    // spinner or [aria-busy=true]. A request that never ends (SSE, long poll) times out.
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
  if (scene.setup) await scene.setup(act)
  attempt.stage = 'checking the precondition in expect'
  if (scene.expect && await scene.expect(act) === false) throw new Error('expect returned false; check that the storyboard data is present')
  events.length = 0
  attempt.stage = 'capturing the beat'
  recording = true
  // The clock starts now on a prepared page, or half a second after the first load. A later navigation does not reset it.
  let painted: number | null = scene.setup || scene.expect || home ? t() : null
  // Chrome may coalesce a navigation's first paint into a later interaction and send the screencast nothing for a
  // static page, so the take would open on its next change. After load, screenshots make it present a frame until one
  // arrives (up to a second). Masked takes take their own snapshots.
  const stamps: number[] = [] // screencast frame times
  let kick: Promise<void> | undefined
  const onLoad = () => {
    const loaded = t()
    painted = loaded + 0.5
    if (masks.length) return
    kick = (async () => {
      for (let i = 0; i < 20 && !stamps.some((s) => s >= loaded); i++) {
        await page.screenshot({ type: 'jpeg', quality: 1 }).catch(ignore)
        await new Promise((resolve) => setTimeout(resolve, 50))
      }
    })()
  }
  if (painted === null) page.once('load', onLoad)
  let end = 0
  const actions = async () => {
    await scene.run(act)
    await page.waitForTimeout(500)
    await kick
    end = t()
  }
  const take = masks.length ? await captureMasked(page, masks, actions, shots) : await captureScreencast(page, viewport, actions, shots, stamps)
  page.off('load', onLoad)
  attempt.stage = 'encoding the footage'
  // Footage from the picture on screen as the clock starts; event times from the clock's start.
  const start = Math.min(painted ?? take.first, events[0]?.t ?? end, end - 1 / fps)
  for (const e of events) {
    e.t -= start
    if (e.end !== undefined) e.end -= start
  }
  // The fps filter repeats the frame on screen at `start` (or the first frame, if it came later) and fills the
  // timeline at a constant 60 fps up to `end`.
  execFileSync('ffmpeg', ['-v', 'error', ...take.input, '-vf', `fps=${fps}:start_time=${(start - take.zero).toFixed(4)},setpts=PTS-STARTPTS,scale=trunc(iw/2)*2:trunc(ih/2)*2`,
    '-t', (end - start).toFixed(4), '-pix_fmt', 'yuv420p', '-c:v', 'libx264', '-crf', '14', '-preset', 'slow', path.join(shots, 'footage.mp4')], { cwd: shots, stdio: 'inherit' })
  const file = { duration: end - start, cutIn: firstMark === undefined ? 0 : Math.max(0, firstMark - start), size: viewport, events, ...(expectResults.length ? { expects: expectResults } : {}) }
  writeFileSync(path.join(shots, 'events.json'), JSON.stringify(file, null, 2))
  const failed = expectResults.filter((e) => !e.pass)
  if (failed.length) console.warn(`${attempt.take.id}: expect failed: ${failed.map((e) => e.label).join(', ')}`)
  return `${take.frames} frames, ${(end - start).toFixed(1)}s, ${events.length} events${expectResults.length ? `, ${expectResults.length - failed.length}/${expectResults.length} expects passed` : ''}`
}

// Playwright's screencast records the take to a constant-rate WebM that starts at the first frame Chrome presented, so
// that frame's onFrame timestamp (ms since the epoch, as the recorder's clock) is the WebM's t = 0.
async function captureScreencast(page: Page, viewport: Viewport, actions: () => Promise<void>, shots: string, stamps: number[]): Promise<Captured> {
  const file = path.join(shots, 'take.webm')
  await page.screencast.start({ path: file, size: { width: viewport.width * 2, height: viewport.height * 2 }, fps, quality: 92,
    onFrame: ({ timestamp }) => { stamps.push(timestamp / 1000) } })
  try {
    await actions()
  } finally {
    await page.screencast.stop()
  }
  const zero = stamps[0]
  if (zero === undefined) throw new Error('Chrome returned no frames')
  return { input: ['-i', file], zero, first: zero, frames: stamps.length }
}

// Snapshots can't come from the screencast, which has no masks: each is a page.screenshot masked inside Chrome.
// Returns them as an ffmpeg concat list, each frame lasting until the next.
async function captureMasked(page: Page, masks: Locator[], actions: () => Promise<void>, shots: string): Promise<Captured> {
  const frames: [string, number][] = [] // [file, seconds]
  const saveFrame = (data: Buffer, at: number) => {
    const file = `${String(frames.length).padStart(6, '0')}.jpg`
    writeFileSync(path.join(shots, file), data)
    frames.push([file, at])
  }
  // Playwright applies each locator mask inside Chrome for each snapshot, including re-rendered elements.
  // Never subscribe to the raw screencast for these takes. A changed/missing mask discards the snapshot.
  const attribute = `data-video-vibe-${randomUUID()}`
  type State = { revision: number; invalidate: (records: MutationRecord[]) => void; observer: MutationObserver }
  const positions = (mark: boolean) => Promise.all(masks.map((locator) => locator.evaluateAll((nodes, { mark, attribute }) => {
    // Ignore temporary screenshot styles outside the app body. If app DOM changes mid-snapshot, even a match
    // which appears and disappears before the second read must invalidate that frame.
    const stored: unknown = Reflect.get(window, attribute)
    let state = stored instanceof Object && 'observer' in stored && stored.observer instanceof MutationObserver && 'revision' in stored && typeof stored.revision === 'number'
      && 'invalidate' in stored && typeof stored.invalidate === 'function' ? stored as State : undefined
    if (!state) {
      const counter = { revision: 0 }
      const invalidate = (records: MutationRecord[]) => { if (records.some((record) => record.attributeName !== attribute)) counter.revision++ }
      const created: State = Object.assign(counter, { invalidate, observer: new MutationObserver(invalidate) })
      Reflect.set(window, attribute, created)
      state = created
      const body = document.querySelector('body')
      if (body) state.observer.observe(body, { subtree: true, attributes: true, childList: true, characterData: true })
    }
    for (const node of nodes) {
      if (mark && !node.hasAttribute(attribute)) node.setAttribute(attribute, '')
    }
    state.invalidate(state.observer.takeRecords())
    const current = state
    return nodes.map((node) => {
      const { x, y, width, height } = node.getBoundingClientRect()
      return [current.revision, node.hasAttribute(attribute), performance.timeOrigin, x, y, width, height]
    })
  }, { mark, attribute })))
  const snapshot = async () => {
    const before = await positions(true)
    if (before.some((boxes) => !boxes.length)) throw new RecordingHint('A redaction target disappeared; mask a persistent container.')
    const at = Date.now() / 1000
    // Also suppress the source subtree: overflowing descendants and top-layer content can paint outside a box.
    const style = `[${attribute}], [${attribute}] * { opacity: 0 !important; transition: none !important; }`
    const data = await page.screenshot({ type: 'jpeg', quality: 92, mask: masks, maskColor: '#000000', style, caret: 'initial', timeout: 15000 })
    if (JSON.stringify(before) === JSON.stringify(await positions(false))) saveFrame(data, at)
  }
  try {
    await snapshot()
    const stop = new AbortController()
    const loop = (async () => { while (!stop.signal.aborted) await snapshot() })()
    // A failed snapshot (a redaction target gone) explains a failed action better than the action's own error.
    const [snapshots, acted] = await Promise.allSettled([loop, actions().finally(() => { stop.abort() })])
    if (snapshots.status === 'rejected') throw snapshots.reason
    if (acted.status === 'rejected') throw acted.reason
  } finally {
    await Promise.all(page.frames().map((frame) => frame.locator(`[${attribute}]`).evaluateAll((nodes, attr) => {
      const stored: unknown = Reflect.get(window, attr)
      if (stored instanceof Object && 'observer' in stored && stored.observer instanceof MutationObserver) stored.observer.disconnect()
      Reflect.deleteProperty(window, attr)
      for (const node of nodes) node.removeAttribute(attr)
    }, attribute).catch(ignore)))
  }
  const firstFrame = frames[0]
  const lastFrame = frames[frames.length - 1]
  if (!firstFrame || !lastFrame) throw new Error('Chrome returned no frames')
  // The last frame holds past the end; the encode's -t trims it to the take's length, so a late final frame never shortens the footage.
  const list = frames.map(([file, at], i) => `file '${file}'\nduration ${((frames[i + 1]?.[1] ?? at + 3600) - at).toFixed(4)}`)
  writeFileSync(path.join(shots, 'frames.txt'), list.join('\n') + `\nfile '${lastFrame[0]}'\n`)
  return { input: ['-f', 'concat', '-safe', '0', '-i', 'frames.txt'], zero: firstFrame[1], first: firstFrame[1], frames: frames.length }
}

// ---- legacy beats: beats/<id>/record.mjs ----------------------------------------------------------------------------
// A beat module's hooks: the beat's own code, called with the act.
const hook = z.custom<(act: Act) => unknown>((value) => typeof value === 'function', 'a function')
const legacyModule = z.object({
  default: hook,
  setup: hook.optional(),
  expect: hook.optional(),
  terminal: z.boolean().optional(),
  viewport: z.object({ width: z.number().int().positive(), height: z.number().int().positive() }).optional(),
})

async function legacyScene(file: string): Promise<Scene> {
  const loaded: unknown = await import(pathToFileURL(file).href)
  const parsed = legacyModule.safeParse(loaded)
  if (!parsed.success) throw new Error(`${file} must export a default async function (and optionally setup, expect, terminal, viewport).`)
  const { default: run, setup, expect, terminal, viewport } = parsed.data
  return { run, setup, expect, terminal, viewport }
}

function projectOrigin(dir: string) {
  const file = path.join(dir, 'package.json')
  if (!existsSync(file)) return undefined
  const parsed = z.object({ videoVibe: z.object({ origin: z.string().optional() }).loose().optional() }).loose().safeParse(JSON.parse(readFileSync(file, 'utf8')))
  return parsed.success ? parsed.data.videoVibe?.origin : undefined
}

const shellArg = (s: string) => (/^[\w./-]+$/.test(s) ? s : "'" + s.replaceAll("'", "'\\''") + "'")
const env = () => ({ cdpUrl: process.env.CDP_URL, headed: Boolean(process.env.HEADED), storageState: process.env.PLAYWRIGHT_STORAGE_STATE })

// `video-vibe record <recordings/name.yaml> ...`, in a project (the current directory): each file's steps, into
// .video-vibe/captures/<name>/. Relative urls resolve against the file's baseUrl, then HOST_ORIGIN, then the config's
// defaults.baseUrl; the viewport defaults to the config's defaults.size; `auth: <name>` signs in with .auth/<name>.json.
export async function recordFiles(files: string[]): Promise<boolean> {
  const root = process.cwd()
  const { defaults } = existsSync(path.join(root, 'video-vibe.config.yaml')) ? readConfig() : configSchema.parse({})
  const takes = files.map((file): Take => {
    const id = projectId(path.basename(file).replace(/\.ya?ml$/iu, ''), 'recording')
    const recording = readRecording(path.resolve(file))
    const base = recording.baseUrl ?? (process.env.HOST_ORIGIN || defaults.baseUrl)
    const paths = captureFiles(id)
    const storageState = recording.auth === undefined ? undefined : path.join(root, authDir, `${recording.auth}.json`)
    if (storageState && !existsSync(storageState)) throw new Error(`${file}: no sign-in at ${path.relative(root, storageState)}. Save one with: npx playwright codegen --save-storage=${path.relative(root, storageState)} <url>`)
    return {
      id, out: path.join(root, generatedDir, paths.dir), video: path.basename(paths.video), retry: `video-vibe record ${shellArg(file)}`, storageState,
      scene: stepsScene(id, { ...recording, viewport: recording.viewport ?? defaults.size }, base, path.dirname(path.resolve(file))),
    }
  })
  return recordTakes(takes, { root, origin: process.env.HOST_ORIGIN || defaults.baseUrl, ...env() })
}

// `video-vibe record <project> [beat|all]`: an older film's beats/<id>/record.mjs, into public/<id>/footage.mp4.
export async function recordLegacy(argv: string[]): Promise<boolean> {
  const [project, which = 'all'] = argv
  if (!project) throw new Error('Usage: record <recordings/name.yaml> ...  or  record <film directory> [beat|all]')
  const root = path.resolve(project)
  const origin = process.env.HOST_ORIGIN || projectOrigin(root)
  if (which === '.' || which === '..' || !which || /[\\/]/.test(which)) throw new Error('Choose a single beat directory name.')
  const beats = which === 'all' ? readdirSync(path.join(root, 'beats')).filter((b) => existsSync(path.join(root, 'beats', b, 'record.mjs'))) : [which]
  const takes: Take[] = []
  for (const beat of beats) {
    const take: Omit<Take, 'scene'> = { id: beat, out: path.join(root, 'public', beat), video: 'footage.mp4', retry: `video-vibe record . ${shellArg(beat)}` }
    const script = path.join(root, 'beats', beat, 'record.mjs')
    if (!existsSync(script)) {
      console.error(`${beat}: finding the beat: Beat "${beat}" has no beats/${beat}/record.mjs to record.`)
      return false
    }
    let scene: Scene
    try {
      scene = await legacyScene(script)
    } catch (error) {
      removeTake({ ...take, scene: { run: ignore } })
      writeTakeMarker({ ...take, scene: { run: ignore } }, 'failed while loading the beat')
      console.error(`${beat}: loading the beat: ${messageOf(error)}`)
      return false
    }
    if (!origin && !scene.terminal) {
      if (existsSync(take.out)) {
        removeTake({ ...take, scene })
        writeTakeMarker({ ...take, scene }, 'failed while checking the origin')
      }
      console.error(`${beat}: checking the origin: No host origin: set videoVibe.origin in ${path.join(root, 'package.json')} or HOST_ORIGIN in the environment`)
      return false
    }
    takes.push({ ...take, scene })
  }
  return recordTakes(takes, { root, origin, ...env() })
}
