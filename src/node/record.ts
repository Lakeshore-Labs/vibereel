// The recorder: `vibereel record recordings/<name>.yaml ...`. Playwright opens the recording's page in Chrome, runs
// its webreel steps (./steps) while page.screencast captures it, then FFmpeg encodes the footage at a constant 60 fps
// into .vibereel/captures/<name>/raw.mp4, and events.json gets every step on the footage's clock.
// A take with redactions is captured as screenshots masked inside Chrome instead, because the screencast cannot mask.
import { execFileSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import type { Browser, Locator, Page } from 'playwright'
import type { ExpectResult, RecordedEvent } from '../artifacts'
import { authDir, captureFiles, generatedDir } from '../artifacts'
import { configSchema } from '../config'
import type { Recording } from '../recording'
import { messageOf, projectId, readConfig } from './load'
import { pacing, type Pace } from './pace'
import { needTools, openChrome, playwrightFfmpeg } from './prereq'
import { openRecording, readRecording, runSteps } from './steps'

// These diagnostics use only recorder-defined text and are safe to display on a redacted take.
class RecordingHint extends Error {}

// Best-effort cleanup: the page or frame may already be gone, and that is fine.
const ignore = () => undefined

const fps = 60

type Viewport = { width: number; height: number }

// A recording file to record: `out` is its captures/<id>/ directory; `retry` the command that records it again.
type Take = { id: string; recording: Recording & { viewport: Viewport }; base: string | undefined; out: string; retry: string; storageState: string | undefined }
type Attempt = { take: Take; stage: string; redacted: boolean }

const shellArg = (s: string) => (/^[\w./-]+$/.test(s) ? s : "'" + s.replaceAll("'", "'\\''") + "'")

// `vibereel record <recordings/name.yaml> ...`, in a project (the current directory): each file's steps, into
// .vibereel/captures/<name>/. Relative urls resolve against the file's baseUrl, then HOST_ORIGIN, then the config's
// defaults.baseUrl; the viewport defaults to the config's defaults.size; `auth: <name>` signs in with .auth/<name>.json.
// Every file is read before Chrome starts. A failed take, one whose `expect` fails included, leaves failed.json and no
// footage. Chrome shows its window, and stays open for the next command; HEADLESS=1 hides it.
export async function recordFiles(files: string[]): Promise<boolean> {
  if (!files.length || files.some((f) => !/\.ya?ml$/iu.test(f))) throw new Error('Usage: vibereel record <recordings/name.yaml> ...')
  const root = process.cwd()
  const { defaults } = existsSync(path.join(root, 'vibereel.config.yaml')) ? readConfig() : configSchema.parse({})
  const takes = files.map((file): Take => {
    const id = projectId(path.basename(file).replace(/\.ya?ml$/iu, ''), 'recording')
    const recording = readRecording(path.resolve(file))
    const storageState = recording.auth === undefined ? undefined : path.join(root, authDir, `${recording.auth}.json`)
    if (storageState && !existsSync(storageState)) throw new Error(`${file}: no sign-in at ${path.relative(root, storageState)}. Save one with: vibereel login ${recording.auth}`)
    return {
      id, recording: { ...recording, viewport: recording.viewport ?? defaults.size }, base: recording.baseUrl ?? (process.env.HOST_ORIGIN || defaults.baseUrl),
      out: path.join(root, generatedDir, captureFiles(id).dir), retry: `vibereel record ${shellArg(file)}`, storageState,
    }
  })
  needTools('ffmpeg')
  const browser = await openChrome()
  let attempt: Attempt | undefined
  try {
    for (const take of takes) {
      attempt = { take, stage: 'opening the recording page', redacted: false }
      await record(take, browser, attempt)
      rmSync(path.join(take.out, 'failed.json'), { force: true })
    }
    return true
  } catch (error) {
    if (!attempt) throw error
    const { take, stage, redacted } = attempt
    removeTake(take)
    writeTakeMarker(take, `failed while ${stage}`)
    const detail = redacted && !(error instanceof RecordingHint)
      ? 'Check the redaction targets and the steps. Sensitive page details were omitted.'
      : messageOf(error)
    console.error(`${take.id}: ${stage}: ${detail}`)
    return false
  } finally {
    await browser.close()
  }
}

// The take's directory is served: keep selectors and application data out of the marker.
function writeTakeMarker(take: Take, detail: string) {
  mkdirSync(take.out, { recursive: true })
  const message = `Recording "${take.id}" ${detail}. Check the recorder output and rerun ${take.retry}.`
  writeFileSync(path.join(take.out, 'failed.json'), JSON.stringify({ message }, null, 2))
}

const removeTake = (take: Take) => { for (const f of ['raw.mp4', 'events.json']) rmSync(path.join(take.out, f), { force: true }) }

async function record(take: Take, browser: Browser, attempt: Attempt) {
  const { viewport } = take.recording
  writeTakeMarker(take, 'has not completed')
  removeTake(take)
  // Staged frames can hold unmasked application content: they stay in the OS temp dir, never in the project, even if
  // the process dies. Only the encoded (masked) footage is copied into the captures directory.
  const shots = mkdtempSync(path.join(tmpdir(), 'vibereel-record-'))
  const phone = viewport.width < 600
  attempt.stage = 'opening the recording page'
  const context = await browser.newContext({ ...(take.storageState ? { storageState: take.storageState } : {}), viewport, deviceScaleFactor: 2, isMobile: phone, hasTouch: phone })
  try {
    const summary = await capture(take, await context.newPage(), shots, attempt)
    // Copied, not renamed: the temp dir may be on another disk. failed.json ("has not completed") stands until both are in.
    copyFileSync(path.join(shots, 'footage.mp4'), path.join(take.out, 'raw.mp4'))
    copyFileSync(path.join(shots, 'events.json'), path.join(take.out, 'events.json'))
    console.log(`${take.id}: ${summary}`)
  } finally {
    try { await context.close() } finally {
      rmSync(shots, { recursive: true, force: true })
    }
  }
}

type Captured = { input: string[]; zero: number; frames: number }

async function capture(take: Take, page: Page, shots: string, attempt: Attempt) {
  const { recording } = take
  const t = () => Date.now() / 1000
  const events: RecordedEvent[] = []
  let firstMark: number | undefined
  attempt.stage = 'preparing the page'
  attempt.redacted = Boolean(recording.redact?.length)
  const masks = await openRecording(page, recording, take.base)
  for (const mask of masks) if (!await mask.count()) throw new RecordingHint('redact: a selector matched nothing on the first page')
  attempt.stage = 'capturing the steps'
  // The clock starts on the prepared page.
  const clock = t()
  let end = 0
  let expects: ExpectResult[] = []
  let paces: Pace[] = []
  const actions = async () => {
    ({ expects, paces } = await runSteps(page, take.id, recording, take.base, t, (event) => {
      if (event.type === 'step' && !/^step-\d+$/.test(event.name)) firstMark ??= event.t
      events.push(event)
    }))
    await page.waitForTimeout(500)
    end = t()
  }
  const taken = masks.length ? await captureMasked(page, masks, actions, shots) : await captureScreencast(page, recording.viewport, actions, shots)
  const failed = expects.filter((e) => !e.pass)
  if (failed.length) {
    attempt.stage = 'checking what it expects'
    throw new RecordingHint(failed.map((e) => `"${e.label}" ${e.detail ?? 'not met'}`).join(', '))
  }
  attempt.stage = 'encoding the footage'
  // Footage from the picture on screen as the clock starts; event times from the clock's start.
  const start = Math.min(clock, events[0]?.t ?? end, end - 1 / fps)
  const pace = pacing(paces.map((p) => ({ ...p, from: p.from - start, to: p.to - start })), end - start)
  const onFootage = (time: number) => pace.at(time - start)
  for (const e of events) {
    e.t = onFootage(e.t)
    if (e.end !== undefined) e.end = onFootage(e.end)
  }
  const duration = onFootage(end)
  // The fps filter repeats the frame on screen at `start` (or the first frame, if it came later) and fills the
  // timeline at a constant 60 fps up to `end`; a paced take then goes back to 60 fps.
  execFileSync('ffmpeg', ['-v', 'error', ...taken.input, '-vf', `fps=${fps}:start_time=${(start - taken.zero).toFixed(4)},setpts=PTS-STARTPTS${pace.filter ? `,${pace.filter},fps=${fps}` : ''},scale=trunc(iw/2)*2:trunc(ih/2)*2`,
    '-t', duration.toFixed(4), '-pix_fmt', 'yuv420p', '-c:v', 'libx264', '-crf', '14', '-preset', 'slow', path.join(shots, 'footage.mp4')], { cwd: shots, stdio: 'inherit' })
  const file = { duration, cutIn: firstMark === undefined ? 0 : Math.max(0, onFootage(firstMark)), size: recording.viewport, events, ...(expects.length ? { expects } : {}) }
  writeFileSync(path.join(shots, 'events.json'), JSON.stringify(file, null, 2))
  return `${duration.toFixed(1)}s, ${events.length} events${expects.length ? `, ${expects.length} expects passed` : ''}`
}

// Playwright's screencast records the take to a constant-rate WebM that starts at the first frame Chrome presented, so
// that frame's onFrame timestamp (ms since the epoch, as the recorder's clock) is the WebM's t = 0.
async function captureScreencast(page: Page, viewport: Viewport, actions: () => Promise<void>, shots: string): Promise<Captured> {
  const file = path.join(shots, 'take.webm')
  const stamps: number[] = []
  await page.screencast.start({ path: file, size: { width: viewport.width * 2, height: viewport.height * 2 }, fps, quality: 92,
    onFrame: ({ timestamp }) => { stamps.push(timestamp / 1000) } }).catch((error: unknown) => {
    throw messageOf(error).includes('ffmpeg') ? new RecordingHint(playwrightFfmpeg) : error
  })
  try {
    await actions()
  } finally {
    await page.screencast.stop()
  }
  const zero = stamps[0]
  if (zero === undefined) throw new Error('Chrome returned no frames')
  return { input: ['-i', file], zero, frames: stamps.length }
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
  const attribute = `data-vibereel-${randomUUID()}`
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
  return { input: ['-f', 'concat', '-safe', '0', '-i', 'frames.txt'], zero: firstFrame[1], frames: frames.length }
}
