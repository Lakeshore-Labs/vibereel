// The files the tools write and the videos read: where they are, and their types. Their zod schemas are on the node
// side (src/node/artifacts.ts), which parses each file it writes or reads; a video reads them as these types, so a
// Player bundles no zod.

// A project's generated files are in .video-vibe/, which is also its Remotion public dir (remotion.config.ts), so a
// video reads them at these paths with staticFile().
export const generatedDir = '.video-vibe'
// Playwright sign-ins (storageState files) are kept out of it, so they never reach a bundle: .auth/<name>.json.
export const authDir = '.auth'
export const captureFiles = (recording: string) => {
  const dir = `captures/${recording}`
  return { dir, video: `${dir}/raw.mp4`, events: `${dir}/events.json`, failed: `${dir}/failed.json` }
}
// Voice takes are shared by every video of the project: a take is tts/<hash8>.mp3 and .json (Take), and the
// .vtt captions written from it. The hash is of what makes the audio (src/node/voice.ts: the line after pronunciations,
// provider, voice, model and settings), so a line said in several videos is voiced once. Each video's
// tts/<video>/takes.json (Takes; <video>: its videos/<video>/ directory) names, for each of its narration keys,
// the take that matches the current narration and voice config: that is the take the video plays.
export const takeFiles = (name: string) => ({ audio: `tts/${name}.mp3`, take: `tts/${name}.json`, captions: `tts/${name}.vtt` })
export const ttsFiles = (video: string) => ({ dir: `tts/${video}`, takes: `tts/${video}/takes.json` })

export type { RecordedEvent, Recorded, ExpectResult, Word, Take, Takes, Failed } from './node/artifacts'
