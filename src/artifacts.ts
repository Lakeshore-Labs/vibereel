// The files the tools write and the videos read, as zod schemas, and where they are. Every reader parses them;
// nothing trusts a file's shape.
import { z } from 'zod'
import { rectSchema } from './parts/schema'

// A project's generated files are in .video-vibe/, which is also its Remotion public dir (remotion.config.ts), so a
// video reads them at these paths with staticFile(). An older film keeps them in public/<id>/ (footage.mp4).
export const generatedDir = '.video-vibe'
export const captureFiles = (recording: string) => {
  const dir = `captures/${recording}`
  return { dir, video: `${dir}/raw.mp4`, events: `${dir}/events.json`, failed: `${dir}/failed.json` }
}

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

// A word of a voice-over, seconds into vo.mp3. ElevenLabs speech-to-text transcripts add `spacing` entries and
// `logprob`; only words count.
export const wordSchema = z.object({ text: z.string(), start: z.number(), end: z.number(), type: z.string() })
export const transcriptSchema = z.object({ text: z.string().exactOptional(), words: z.array(wordSchema.loose()) })

// vo.json: what the active take says and how it was made.
export const voiceMetaSchema = z.object({
  text: z.string().exactOptional(),
  made: z.string().exactOptional(),
  provider: z.string().exactOptional(),
  voice: z.string().exactOptional(),
  seconds: z.number().exactOptional(),
  history: z.string().exactOptional(),
  rejected: z.boolean().exactOptional(),
}).loose()

export const failedSchema = z.object({ message: z.string().exactOptional() })

export type RecordedEvent = z.infer<typeof recordedEventSchema>
export type RecordedFile = z.infer<typeof recordedSchema>
export type ExpectResult = z.infer<typeof expectResultSchema>
export type TranscriptWord = z.infer<typeof wordSchema>
export type VoiceMeta = z.infer<typeof voiceMetaSchema>
