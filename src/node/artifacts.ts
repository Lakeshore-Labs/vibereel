// The files the tools write, as zod schemas (where they are and their types: ../artifacts). The node side parses each
// file it writes or reads with its schema; nothing trusts a file's shape.
import { z } from 'zod'
import { rectSchema } from '../parts/schema'

// One logged moment of a take: a mark, a click (x, y: its point), a terminal command, or (from the steps recorder)
// a step, with its end and its target's rect in the recording's CSS px.
export const recordedEventSchema = z.object({
  t: z.number().describe('Recording seconds'),
  name: z.string(),
  type: z.string().exactOptional().describe('mark | sh | step; absent on older clicks and marks'),
  x: z.number().exactOptional(),
  y: z.number().exactOptional(),
  cmd: z.string().exactOptional(),
  end: z.number().exactOptional().describe('Recording seconds the step finished'),
  action: z.string().exactOptional().describe('The webreel action of a step'),
  rect: rectSchema.exactOptional().describe("The step's target, recording CSS px"),
})

export const expectResultSchema = z.object({ label: z.string(), pass: z.boolean(), detail: z.string().exactOptional() })

// events.json. `size` is the viewport in CSS px; footage.mp4 may be captured at a multiple of it.
export const recordedSchema = z.object({
  duration: z.number().min(0),
  cutIn: z.number().min(0).exactOptional().describe('Recording seconds of the first mark'),
  size: z.object({ width: z.number().positive(), height: z.number().positive() }),
  events: z.array(recordedEventSchema),
  expects: z.array(expectResultSchema).exactOptional().describe('The recording’s expect results'),
})

// A word of a voice take, seconds into its audio.
export const wordSchema = z.object({ text: z.string(), start: z.number(), end: z.number(), type: z.string() })

// tts/<hash8>.json: what the take says, its word timings, and how it was made.
export const takeSchema = z.object({
  text: z.string(),
  words: z.array(wordSchema),
  seconds: z.number().positive(),
  provider: z.enum(['elevenlabs', 'say']),
  voice: z.string(),
  model: z.string().exactOptional(),
  history: z.string().exactOptional().describe('ElevenLabs history item: --restore downloads the audio again for free'),
  made: z.iso.datetime(),
})

// tts/<video>/takes.json: narration key → the current take's name, its <hash8>.
export const takesSchema = z.record(z.string(), z.string().regex(/^[0-9a-f]{8}$/u))

export const failedSchema = z.object({ message: z.string().exactOptional() })

export type RecordedEvent = z.infer<typeof recordedEventSchema>
export type Recorded = z.infer<typeof recordedSchema>
export type ExpectResult = z.infer<typeof expectResultSchema>
export type Word = z.infer<typeof wordSchema>
export type Take = z.infer<typeof takeSchema>
export type Takes = z.infer<typeof takesSchema>
export type Failed = z.infer<typeof failedSchema>
