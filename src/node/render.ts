// `reelvibe render [video ...] [--master]`: each video to out/<video>.mp4 with Remotion's CLI, so remotion.config.ts
// (entry, public dir, webpack) applies. The project is bundled once and every video renders from that bundle. With no
// video named, every video version in remotion.ts renders: a composition whose id is its version, not a beat alone
// (`<video>-beat-…`) or a Studio tuning shot. --master then masters each into out/<video>.mastered.mp4.
import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { getCompositions } from '@remotion/renderer'
import { projectId } from './load'
import { master } from './master'

// The project's Remotion CLI (@remotion/cli, a project dependency), run with the given arguments.
function remotion(args: string[]) {
  const cli = path.join(path.dirname(createRequire(path.resolve('package.json')).resolve('@remotion/cli/package.json')), 'remotion-cli.js')
  const run = spawnSync(process.execPath, [cli, ...args], { stdio: 'inherit' })
  if (run.status !== 0) throw new Error(`remotion ${args[0]} failed.`)
}

export async function render(args: string[]) {
  const mastered = args.includes('--master')
  const named = args.filter((a) => a !== '--master')
  if (named.some((a) => a.startsWith('-'))) throw new Error('Usage: reelvibe render [video ...] [--master]')
  const bundle = mkdtempSync(path.join(tmpdir(), 'reelvibe-bundle-'))
  try {
    remotion(['bundle', `--out-dir=${bundle}`])
    const videos = named.length ? named.map((v) => projectId(v, 'video'))
      : (await getCompositions(bundle, { logLevel: 'error' })).filter((c) => c.defaultProps.version === c.id).map((c) => c.id)
    if (!videos.length) throw new Error('remotion.ts registers no videos.')
    for (const video of videos) {
      const out = path.join('out', `${video}.mp4`)
      remotion(['render', bundle, video, out])
      if (mastered) master([out, path.join('out', `${video}.mastered.mp4`)])
    }
  } finally {
    rmSync(bundle, { recursive: true, force: true })
  }
}
