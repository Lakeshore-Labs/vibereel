// vibereel master <in.mp4> <out.mp4>: normalise a render's loudness to -16 LUFS integrated, -1.5 dBTP true peak and
// LRA 11 with FFmpeg's loudnorm in two passes: measure, then apply one linear gain from those measurements so the mix
// (voice over ducked music) keeps its dynamics. The picture is copied untouched; the audio is re-encoded as AAC.
import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import path from 'node:path'
import { z } from 'zod'
import { missingTool, needTools } from './prereq'

const target = 'I=-16:TP=-1.5:LRA=11'

// Runs the system ffmpeg and returns its stderr, where its filters (loudnorm, showinfo, ssim) print.
export function ffmpeg(args: string[]) {
  const run = spawnSync('ffmpeg', ['-hide_banner', '-nostdin', ...args], { encoding: 'utf8', stdio: ['ignore', 'ignore', 'pipe'], maxBuffer: 1 << 26 })
  if (run.error && 'code' in run.error && run.error.code === 'ENOENT') throw new Error(missingTool('ffmpeg'))
  if (run.status !== 0) throw new Error(`ffmpeg failed: ${run.stderr.trim().split('\n').at(-1)}`)
  return run.stderr
}

// The JSON block loudnorm prints last on stderr.
const measurement = z.object({
  input_i: z.string(), input_tp: z.string(), input_lra: z.string(), input_thresh: z.string(), target_offset: z.string(),
  output_i: z.string(), output_tp: z.string(), output_lra: z.string(), normalization_type: z.string(),
})
const loudnorm = (stderr: string) => measurement.parse(JSON.parse(stderr.slice(stderr.lastIndexOf('{'), stderr.lastIndexOf('}') + 1)))

export function master(args: string[]) {
  if (args.length !== 2) throw new Error('Usage: vibereel master <in.mp4> <out.mp4>')
  const [input = '', output = ''] = args
  needTools('ffmpeg')
  if (!existsSync(input)) throw new Error(`No such file: ${input}`)
  if (path.resolve(input) === path.resolve(output)) throw new Error('Write the mastered film to a new file.')
  const m = loudnorm(ffmpeg(['-i', input, '-vn', '-af', `loudnorm=${target}:print_format=json`, '-f', 'null', '-']))
  if (!Number.isFinite(Number(m.input_i))) throw new Error(`${input} has no measurable audio. Render it with sound first.`)
  const measured = `measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}:offset=${m.target_offset}`
  // loudnorm works at 192 kHz; bring it back to 48 kHz.
  const done = loudnorm(ffmpeg(['-y', '-i', input, '-map', '0', '-c', 'copy', '-af', `loudnorm=${target}:${measured}:linear=true:print_format=json`,
    '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', output]))
  console.log(`${output}: ${m.input_i} → ${done.output_i} LUFS integrated, true peak ${done.output_tp} dBTP, range ${done.output_lra} LU`)
  // A range wider than LRA 11, or a gain that would push peaks past -1.5 dBTP, makes loudnorm compress dynamically.
  if (done.normalization_type !== 'linear') console.warn(`The mix's loudness range (${m.input_lra} LU) or peaks needed dynamic normalisation, which can land short of -16 LUFS. Even out the mix (sound.music, sound.ducked) and master again.`)
}
