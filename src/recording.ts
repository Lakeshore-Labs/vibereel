// A recording file, recordings/<name>.yaml: what Playwright opens and does while it records. The steps are webreel's
// step vocabulary (vercel-labs/webreel, Apache-2.0: https://webreel.dev/schema/v1.json and
// packages/webreel/src/lib/types.ts), as zod; field names and meanings are webreel's. We execute them with our own
// Playwright recorder (src/node/record.ts, src/node/steps.ts), which also logs each step's start and end and its
// target's rect. Ours, beside webreel's: `speed`, `wait.reload`, `redact` and `expect`. webreel's `screenshot` is left out: a
// still of the page would bypass the take's redaction; take stills from the footage (remotion still) instead.
import { z } from 'zod'

const label = z.string().min(1).exactOptional().describe('Names the step: its start and end are logged in events.json under this name')
const description = z.string().exactOptional()
const delay = z.number().min(0).exactOptional().describe('ms to wait after the step')
const speed = z.number().positive().exactOptional().describe('vibereel extension: the footage plays this step, its delay included, this many times faster, such as 8 for a long wait')

// An element: by visible text or a selector, optionally inside the element `within` matches. With our recorder a
// selector is a Playwright selector (CSS plus its extensions, such as :has-text()).
const targetFields = {
  text: z.string().exactOptional(),
  selector: z.string().exactOptional(),
  within: z.string().exactOptional().describe('Selector of a container to search in'),
}
const needsTarget = (s: { text?: string | undefined; selector?: string | undefined }) => s.text !== undefined || s.selector !== undefined
const targetObject = z.object(targetFields)
const elementTargetSchema = targetObject.refine(needsTarget, { error: 'A target needs text or a selector' })
const targetMessage = { message: 'This step needs text or a selector' }

const pauseStep = z.object({ action: z.literal('pause'), speed, ms: z.number().min(0), label, description })
const clickStep = z.object({ action: z.literal('click'), speed, ...targetFields, modifiers: z.array(z.string()).exactOptional(), label, delay, description })
const keyStep = z.object({ action: z.literal('key'), speed, key: z.string().min(1), target: z.union([z.string(), elementTargetSchema]).exactOptional(), label, delay, description })
const dragStep = z.object({ action: z.literal('drag'), speed, from: elementTargetSchema, to: elementTargetSchema, label, delay, description })
const typeStep = z.object({ action: z.literal('type'), speed, text: z.string(), selector: z.string().exactOptional(), within: z.string().exactOptional(), charDelay: z.number().min(0).exactOptional(), label, delay, description })
const scrollStep = z.object({ action: z.literal('scroll'), speed, x: z.number().exactOptional(), y: z.number().exactOptional(), ...targetFields, label, delay, description })
const waitStep = z.object({
  action: z.literal('wait'), speed, ...targetFields, timeout: z.number().min(0).exactOptional().describe('ms'),
  // Extension: webreel's wait only polls. A job page that does not update itself needs reloading while it is waited on.
  reload: z.number().positive().exactOptional().describe('vibereel extension: reload the page every this many ms while waiting'),
  label, delay, description,
})
const moveToStep = z.object({ action: z.literal('moveTo'), speed, ...targetFields, label, delay, description })
const navigateStep = z.object({ action: z.literal('navigate'), speed, url: z.string().min(1), label, delay, description })
const hoverStep = z.object({ action: z.literal('hover'), speed, ...targetFields, label, delay, description })
const selectStep = z.object({ action: z.literal('select'), speed, ...targetFields, value: z.string(), label, delay, description })

export const stepSchema = z.discriminatedUnion('action', [
  pauseStep, clickStep, keyStep, dragStep, typeStep, scrollStep, waitStep, moveToStep, navigateStep, hoverStep, selectStep,
]).superRefine((step, ctx) => {
  // webreel's runner requires a target for these; wait needs one too (there is nothing else to wait for).
  if ((step.action === 'click' || step.action === 'moveTo' || step.action === 'hover' || step.action === 'wait' || step.action === 'select') && !needsTarget(step)) {
    ctx.addIssue({ code: 'custom', ...targetMessage })
  }
})

export type Step = z.infer<typeof stepSchema>

// webreel's `include`: files of shared steps, `{ steps: [...] }`, prepended to the recording's own.
export const includeFileSchema = z.object({ steps: z.array(stepSchema) })

// Checked after the steps: the element is there (count: exactly that many). One that is not fails the take.
export const expectSchema = targetObject.extend({
  label: z.string().min(1),
  count: z.number().int().min(0).exactOptional(),
}).strict().refine(needsTarget, { error: 'An expect needs text or a selector' })

// The file, as a webreel video: open `url` (absolute, or relative to baseUrl), wait for `waitFor`, run the steps.
export const recordingSchema = z.object({
  $schema: z.string().exactOptional(),
  url: z.string().min(1).describe('First page, absolute or relative to baseUrl'),
  baseUrl: z.string().exactOptional().describe('Default: the project config defaults.baseUrl, or HOST_ORIGIN'),
  auth: z.string().regex(/^[\w-][\w.-]*$/u).exactOptional().describe('Start signed in with the Playwright storageState .auth/<auth>.json'),
  viewport: z.object({ width: z.number().int().positive(), height: z.number().int().positive() }).exactOptional().describe('CSS px, default 1920x1080'),
  waitFor: z.union([z.string(), targetObject]).exactOptional().describe('A selector, or a target, to wait for before the steps'),
  include: z.array(z.string()).exactOptional().describe('Files of shared steps ({ steps: [...] }), relative to this file, run first (webreel include)'),
  steps: z.array(stepSchema).default([]),
  redact: z.array(z.object({ selector: z.string().min(1), within: z.string().exactOptional() }).strict()).exactOptional()
    .describe('Every element a selector matches is masked in every captured frame'),
  expect: z.array(expectSchema).exactOptional(),
}).strict()

export type Recording = z.output<typeof recordingSchema>
