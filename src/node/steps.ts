// Runs a recording file's webreel steps with Playwright, inside the recorder's take (./record). Each step is logged with its
// start, end, action and target rect (recording CSS px), so a video can place its camera and highlights by label. Semantics follow webreel's runner (packages/webreel/src/lib/runner.ts): a target is the first element
// with the text, or matching the selector, inside the first `within` match; `delay` waits after the step; scroll is
// smooth and settles for 500 ms. Where webreel moves its drawn cursor (moveTo), we move the real mouse.
import { readFileSync } from 'node:fs'
import path from 'node:path'
import type { Locator, Page } from 'playwright'
import { parse } from 'yaml'
import { includeFileSchema, recordingSchema, type Recording, type Step } from '../recording'
import { messageOf, parseFile } from './load'
import type { ExpectResult, RecordedEvent } from '../artifacts'
import type { Rect } from '../parts/schema'
import type { Pace } from './pace'

type Target = { text?: string | undefined; selector?: string | undefined; within?: string | undefined }

// Every element the target matches; `locate` is the first of them, as webreel acts on.
function locateAll(page: Page, target: Target): Locator {
  const scope = target.within ? page.locator(target.within).first() : page
  // Both: the selector's elements that contain the text.
  if (target.selector !== undefined) return target.text === undefined ? scope.locator(target.selector) : scope.locator(target.selector).filter({ hasText: target.text })
  if (target.text !== undefined) return scope.getByText(target.text)
  throw new Error('A target needs text or a selector')
}
const locate = (page: Page, target: Target): Locator => locateAll(page, target).first()

const describe = (t: Target) => [t.selector && `selector ${JSON.stringify(t.selector)}`, t.text !== undefined && `text ${JSON.stringify(t.text)}`, t.within && `within ${JSON.stringify(t.within)}`].filter(Boolean).join(' ')

// The target's rect as it will be acted on: visible, and scrolled into view first (as Playwright's actions do).
async function rectOf(locator: Locator, target: Target) {
  await locator.waitFor({ state: 'visible', timeout: 15000 }).catch(() => {
    throw new Error(`No visible element for ${describe(target)}`)
  })
  await locator.scrollIntoViewIfNeeded()
  const box = await locator.boundingBox()
  if (!box) throw new Error(`No visible element for ${describe(target)}`)
  return { x: box.x, y: box.y, w: box.width, h: box.height }
}

const resolveUrl = (url: string, base: string | undefined) => {
  if (/^[a-z][a-z\d+.-]*:/i.test(url)) return url
  if (!base) throw new Error(`"${url}" is relative: set baseUrl in the recording, defaults.baseUrl in vibereel.config.yaml, or HOST_ORIGIN`)
  return new URL(url, base).href
}

const modifierKeys = new Map<string, 'Alt' | 'Control' | 'Meta' | 'Shift'>([['ctrl', 'Control'], ['control', 'Control'], ['shift', 'Shift'], ['alt', 'Alt'], ['meta', 'Meta'], ['cmd', 'Meta']])

// Runs one step. Returns its target's rect, for a click its point, and `t`: the moment just before the action, once
// its target is ready (a click is logged when it happens, not when its target started to be waited for).
async function runStep(step: Step, page: Page, base: string | undefined, now: () => number): Promise<{ t?: number; rect?: Rect; point?: { x: number; y: number } }> {
  const ready = async (locator: Locator, target: Target) => {
    const rect = await rectOf(locator, target)
    return { rect, t: now() }
  }
  switch (step.action) {
    case 'pause':
      await page.waitForTimeout(step.ms)
      return {}
    case 'click': {
      const locator = locate(page, step)
      const modifiers = (step.modifiers ?? []).map((m) => {
        const key = modifierKeys.get(m.toLowerCase())
        if (!key) throw new Error(`Unknown modifier "${m}" (use ${[...modifierKeys.keys()].join(', ')})`)
        return key
      })
      const { rect, t } = await ready(locator, step)
      await locator.click(modifiers.length ? { modifiers } : {})
      return { t, rect, point: { x: rect.x + rect.w / 2, y: rect.y + rect.h / 2 } }
    }
    case 'key': {
      if (typeof step.target === 'string') await page.locator(step.target).first().focus()
      else if (step.target) await locate(page, step.target).focus()
      await page.keyboard.press(step.key)
      return {}
    }
    case 'drag': {
      const from = locate(page, step.from)
      const to = locate(page, step.to)
      const { rect, t } = await ready(from, step.from)
      await from.dragTo(to)
      return { t, rect }
    }
    case 'type': {
      const delay = step.charDelay ?? 45
      if (step.selector === undefined) {
        await page.keyboard.type(step.text, { delay })
        return {}
      }
      const locator = locate(page, { selector: step.selector, within: step.within })
      const { rect, t } = await ready(locator, { selector: step.selector })
      await locator.click()
      await locator.pressSequentially(step.text, { delay })
      return { t, rect, point: { x: rect.x + rect.w / 2, y: rect.y + rect.h / 2 } }
    }
    case 'scroll': {
      const by = { left: step.x ?? 0, top: step.y ?? 0 }
      if (step.selector !== undefined || step.text !== undefined) {
        const locator = locate(page, step)
        await locator.evaluate((el, by) => { el.scrollBy({ ...by, behavior: 'smooth' }) }, by)
      } else {
        await page.evaluate((by) => { window.scrollBy({ ...by, behavior: 'smooth' }) }, by)
      }
      await page.waitForTimeout(500)
      return {}
    }
    case 'wait': {
      const locator = locate(page, step)
      const timeout = step.timeout ?? 30000
      if (step.reload === undefined) {
        await locator.waitFor({ state: 'visible', timeout })
      } else {
        // Extension: a page that does not update itself is reloaded every `reload` ms until the target shows.
        const deadline = Date.now() + timeout
        for (;;) {
          const left = deadline - Date.now()
          if (left <= 0) throw new Error(`wait: no visible element for ${describe(step)} after ${timeout} ms`)
          const shown = await locator.waitFor({ state: 'visible', timeout: Math.min(step.reload, left) }).then(() => true, () => false)
          if (shown) break
          if (Date.now() < deadline) await page.reload({ waitUntil: 'domcontentloaded' })
        }
      }
      return { rect: await rectOf(locator, step) }
    }
    case 'moveTo':
    case 'hover': {
      const locator = locate(page, step)
      const { rect, t } = await ready(locator, step)
      if (step.action === 'hover') await locator.hover()
      else await page.mouse.move(rect.x + rect.w / 2, rect.y + rect.h / 2, { steps: 12 })
      return { t, rect }
    }
    case 'navigate':
      await page.goto(resolveUrl(step.url, base), { waitUntil: 'domcontentloaded' })
      return {}
    case 'select': {
      const locator = locate(page, step)
      const { rect, t } = await ready(locator, step)
      await locator.selectOption(step.value)
      return { t, rect }
    }
  }
}

// recordings/<name>.yaml, with its included steps (paths relative to the file) run first.
export function readRecording(file: string): Recording {
  const yaml = (f: string): unknown => parse(readFileSync(f, 'utf8'))
  const recording = parseFile(recordingSchema, file, yaml)
  const included = (recording.include ?? []).flatMap((f) => parseFile(includeFileSchema, path.resolve(path.dirname(file), f), yaml).steps)
  return { ...recording, steps: [...included, ...recording.steps] }
}

// Opens the recording's first page and waits for it; returns its redactions, every element each selector matches.
export async function openRecording(page: Page, recording: Recording, base: string | undefined): Promise<Locator[]> {
  await page.goto(resolveUrl(recording.url, base), { waitUntil: 'domcontentloaded' })
  const waitFor = recording.waitFor
  if (waitFor !== undefined) await locate(page, typeof waitFor === 'string' ? { selector: waitFor } : waitFor).waitFor({ state: 'visible', timeout: 30000 })
  return (recording.redact ?? []).map((rule) => locateAll(page, rule))
}

// Runs the steps, logging each on `now`'s clock, then the expect checks (while still recording); returns their results
// and the steps to play faster, on the same clock.
export async function runSteps(page: Page, id: string, recording: Recording, base: string | undefined, now: () => number, log: (event: RecordedEvent) => void): Promise<{ expects: ExpectResult[]; paces: Pace[] }> {
  const paces: Pace[] = []
  for (const [i, step] of recording.steps.entries()) {
    const start = now()
    let result
    try {
      result = await runStep(step, page, base, now)
    } catch (error) {
      throw new Error(`${id}: step ${i + 1} (${step.action}${step.label ? ` "${step.label}"` : ''}) failed: ${messageOf(error)}`, { cause: error })
    }
    log({
      t: result.t ?? start, end: now(), type: 'step', action: step.action, name: step.label ?? `step-${i + 1}`,
      ...(result.rect && { rect: result.rect }),
      ...(result.point && { x: result.point.x, y: result.point.y }),
    })
    if (step.action !== 'pause' && step.delay) await page.waitForTimeout(step.delay)
    if (step.speed !== undefined) paces.push({ from: start, to: now(), speed: step.speed })
  }
  const results: ExpectResult[] = []
  for (const check of recording.expect ?? []) {
    // Up to 5 s for the page to settle into the expected state.
    const matches = locateAll(page, check)
    const met = async () => { const n = await matches.count(); return check.count === undefined ? n > 0 : n === check.count }
    for (let tries = 0; tries < 50 && !(await met()); tries++) await page.waitForTimeout(100)
    const count = await matches.count()
    const pass = check.count === undefined ? count > 0 : count === check.count
    results.push({ label: check.label, pass, ...(pass ? {} : { detail: `found ${count}` }) })
  }
  return { expects: results, paces }
}
