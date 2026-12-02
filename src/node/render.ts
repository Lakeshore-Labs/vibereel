// `vibereel render [video ...] [--master | --preview]`: each video to out/<video>.mp4 with Remotion's CLI, so
// remotion.config.ts (entry, public dir, webpack) applies. The project is bundled once and every video renders from that
// bundle. With no video named, every video version in remotion.ts renders: a composition whose id is its version, not a
// beat alone (`<video>-beat-…`) or a Studio tuning shot. --master then masters each into out/<video>.mastered.mp4;
// --preview renders a quick look instead, to out/<video>.preview.mp4 (half size, x264's fastest preset), and its
// timeline, each beat's start frame and line, to out/<video>.preview.json: what `vibereel review` reads.
import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { getCompositions, selectComposition } from '@remotion/renderer'
import { z } from 'zod'
import type { Props } from '../film'
import { projectId } from './load'
import { master } from './master'
import { needTools } from './prereq'

// The project's Remotion CLI (@remotion/cli, a project dependency), run with the given arguments.
function remotion(args: string[]) {
  const cli = path.join(path.dirname(createRequire(path.resolve('package.json')).resolve('@remotion/cli/package.json')), 'remotion-cli.js')
  const run = spawnSync(process.execPath, [cli, ...args], { stdio: 'inherit' })
  if (run.status !== 0) throw new Error(`remotion ${args[0]} failed.`)
}

// `then`, given the project bundled once with Remotion's CLI (so remotion.config.ts applies) into a temporary directory.
export async function withBundle<T>(then: (bundle: string) => Promise<T>): Promise<T> {
  const bundle = mkdtempSync(path.join(tmpdir(), 'vibereel-bundle-'))
  try {
    remotion(['bundle', `--out-dir=${bundle}`])
    return await then(bundle)
  } finally {
    rmSync(bundle, { recursive: true, force: true })
  }
}

// A preview: half the size and x264's fastest preset. Concurrency stays Remotion's (half the cores, or remotion.config.ts's
// Config.setConcurrency): more tabs than that only slowed a film of Live components (3 of 14 cores rendered fastest).
const preview = ['--scale=0.5', '--x264-preset=ultrafast']

// A video's preview and its timeline: each beat's start frame and line (none for a composition that is not a film).
export const timelineSchema = z.object({
  fps: z.number(),
  segments: z.array(z.object({ beat: z.string(), variant: z.string().optional(), line: z.string(), startFrame: z.number() })),
})
type Timeline = z.input<typeof timelineSchema>
export const previewFiles = (video: string) => ({ video: path.join('out', `${video}.preview.mp4`), timeline: path.join('out', `${video}.preview.json`) })

const beatName = (s: { beat: string; variant?: string | undefined }) => s.variant ? `${s.beat}:${s.variant}` : s.beat

// One beat of a video as a preview, for `vibereel review <video> --beat <id>`: its frames only (from its start to the
// next beat's), rendered at the preview's size to out/<video>.beat-<id>.preview.mp4, which holds them from 0.
export async function renderBeat(video: string, beat: string) {
  return withBundle(async (bundle) => {
    const { fps, durationInFrames, props } = await selectComposition({ serveUrl: bundle, id: video, logLevel: 'error' })
    const segments = (props as Props).segments ?? []
    const i = segments.findIndex((s) => s.beat === beat || beatName(s) === beat)
    const segment = segments[i]
    if (!segment) throw new Error(`${video} has no beat ${beat}${segments.length ? `; its beats: ${segments.map(beatName).join(', ')}` : ': it is not a film'}.`)
    const start = segment.startFrame
    const end = (segments[i + 1]?.startFrame ?? durationInFrames) - 1
    const file = path.join('out', `${video}.beat-${beatName(segment).replace(':', '.')}.preview.mp4`)
    remotion(['render', bundle, video, file, ...preview, `--frames=${start}-${end}`])
    return { file, start, end, fps, segments, name: beatName(segment) }
  })
}

export async function render(args: string[]) {
  const mastered = args.includes('--master')
  const previewed = args.includes('--preview')
  const named = args.filter((a) => a !== '--master' && a !== '--preview')
  if (named.some((a) => a.startsWith('-')) || (mastered && previewed)) throw new Error('Usage: vibereel render [video ...] [--master | --preview]')
  if (mastered) needTools('ffmpeg')
  await withBundle(async (bundle) => {
    const videos = named.length ? named.map((v) => projectId(v, 'video'))
      : (await getCompositions(bundle, { logLevel: 'error' })).filter((c) => c.defaultProps.version === c.id).map((c) => c.id)
    if (!videos.length) throw new Error('remotion.ts registers no videos.')
    for (const video of videos) {
      if (previewed) {
        const files = previewFiles(video)
        remotion(['render', bundle, video, files.video, ...preview])
        const { fps, props } = await selectComposition({ serveUrl: bundle, id: video, logLevel: 'error' })
        writeFileSync(files.timeline, JSON.stringify({ fps, segments: (props as Props).segments ?? [] } satisfies Timeline))
        continue
      }
      const out = path.join('out', `${video}.mp4`)
      remotion(['render', bundle, video, out])
      if (mastered) master([out, path.join('out', `${video}.mastered.mp4`)])
    }
  })
}
