// The files the tools write and the videos read, as zod schemas, and where they are. Every reader parses them;
// nothing trusts a file's shape.
import { z } from 'zod'
import { rectSchema } from './parts/schema'

// A project's generated files are in .video-vibe/, which is also its Remotion public dir (remotion.config.ts), so a
// video reads them at these paths with staticFile().
export const generatedDir = '.video-vibe'
// Playwright sign-ins (storageState files) are kept out of it, so they never reach a bundle: .auth/<name>.json.
export const authDir = '.auth'
export const captureFiles = (recording: string) => {
  const dir = `captures/${recording}`
  return { dir, video: `${dir}/raw.mp4`, events: `${dir}/events.json`, failed: `${dir}/failed.json` }
}
// A video's voice takes are in tts/<video>/ (<video>: its videos/<video>/ directory). A take of a narration line is
// <key>-<hash8>.mp3 and .json (takeSchema), and the .vtt captions written from it; the hash is of what makes the audio
// (src/node/voice.ts), so an unchanged line is never voiced again. takes.json (takesSchema) names, for each line, the
// take that matches the current narration and voice config: that is the take a video plays.
export const ttsFiles = (video: string) => {
  const dir = `tts/${video}`
  return { dir, takes: `${dir}/takes.json`, take: (name: string) => ({ audio: `${dir}/${name}.mp3`, take: `${dir}/${name}.json`, captions: `${dir}/${name}.vtt` }) }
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

// A word of a voice take, seconds into its audio.
export const wordSchema = z.object({ text: z.string(), start: z.number(), end: z.number(), type: z.string() })

// tts/<key>-<hash8>.json: what the take says, its word timings, and how it was made.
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

// tts/<video>/takes.json: narration key → the current take's name, <key>-<hash8>.
export const takesSchema = z.record(z.string(), z.string().regex(/^[\w-][\w.-]*-[0-9a-f]{8}$/u))

export const failedSchema = z.object({ message: z.string().exactOptional() })

export type RecordedEvent = z.infer<typeof recordedEventSchema>
export type Recorded = z.infer<typeof recordedSchema>
export type ExpectResult = z.infer<typeof expectResultSchema>
export type Word = z.infer<typeof wordSchema>
export type Take = z.infer<typeof takeSchema>
