import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { test } from 'node:test'
import { changes } from '@lakeshore-labs/vibereel/node'

function video(dir, name, seconds, filter) {
  const file = path.join(dir, name)
  const run = spawnSync('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', `color=gray:s=160x90:r=10:d=${seconds}`, '-vf', filter, '-pix_fmt', 'yuv420p', file])
  assert.equal(run.status, 0, run.stderr?.toString())
  return file
}

test('review picks the frames where the picture changes, with the first and last', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'vibereel-review-'))
  try {
    // 2 s at 10 fps: grey, then a white box at 0.5 s and a black one at 0.6 s (one burst), then all black at 1.5 s.
    const cuts = video(dir, 'cuts.mp4', 2,
      "drawbox=x=40:y=20:w=80:h=50:c=white:t=fill:enable='gte(t,0.5)',drawbox=x=40:y=20:w=80:h=50:c=black:t=fill:enable='gte(t,0.6)',drawbox=c=black:t=fill:enable='gte(t,1.5)'")
    assert.deepEqual(changes(cuts, 10, 20, 96), [0, 6, 15, 19])
    // 5 s: black, fading to grey from 1 s to 4 s, too little each frame for FFmpeg's scene score to pick any: the change
    // adds up since the last frame kept.
    const fade = video(dir, 'fade.mp4', 5, 'fade=t=in:st=1:d=3')
    assert.deepEqual(changes(fade, 10, 50, 96), [0, 22, 34, 49])
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
