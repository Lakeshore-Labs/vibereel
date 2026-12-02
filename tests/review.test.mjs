import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { test } from 'node:test'
import { changes } from '@lakeshore-labs/reelvibe/node'

test('review picks the frames where the picture changes, with the first and last', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'reelvibe-review-'))
  try {
    // 2 s at 10 fps: grey, then a white box at 0.5 s and a black one at 0.6 s (one burst), then all black at 1.5 s.
    const video = path.join(dir, 'v.mp4')
    const run = spawnSync('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', 'color=gray:s=160x90:r=10:d=2', '-vf',
      "drawbox=x=40:y=20:w=80:h=50:c=white:t=fill:enable='gte(t,0.5)',drawbox=x=40:y=20:w=80:h=50:c=black:t=fill:enable='gte(t,0.6)',drawbox=c=black:t=fill:enable='gte(t,1.5)'",
      '-pix_fmt', 'yuv420p', video])
    assert.equal(run.status, 0, run.stderr?.toString())
    assert.deepEqual(changes(video, 10, 20, 0.05), [0, 6, 15, 19])
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
