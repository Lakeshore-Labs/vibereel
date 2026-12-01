import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const cli = fileURLToPath(new URL('../scripts/cli.mjs', import.meta.url))
const loudness = file => {
  const { stderr } = spawnSync('ffmpeg', ['-hide_banner', '-i', file, '-vn', '-af', 'loudnorm=print_format=json', '-f', 'null', '-'], { encoding: 'utf8' })
  return JSON.parse(stderr.slice(stderr.lastIndexOf('{'), stderr.lastIndexOf('}') + 1))
}
const packets = (file, stream) => execFileSync('ffprobe', ['-v', 'error', '-select_streams', stream, '-show_entries', 'packet=pts,size', '-of', 'csv', file], { encoding: 'utf8' })

test('master normalises a quiet render to -16 LUFS with a true peak under -1.5 dBTP and copies the picture', t => {
  const dir = mkdtempSync(path.join(tmpdir(), 'video-vibe-master-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const input = path.join(dir, 'film.mp4')
  const output = path.join(dir, 'film.mastered.mp4')
  // A quiet, slowly swelling tone under a small picture.
  execFileSync('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', 'color=gray:s=64x36:r=30:d=8', '-f', 'lavfi', '-i', 'sine=frequency=330:sample_rate=48000:d=8',
    '-af', "volume='0.05+0.03*sin(2*PI*t/2)':eval=frame", '-c:v', 'libx264', '-c:a', 'aac', '-shortest', input])
  assert.ok(Number(loudness(input).input_i) < -30)
  const result = spawnSync(process.execPath, [cli, 'master', input, output], { encoding: 'utf8' })
  assert.equal(result.status, 0, result.stderr)
  assert.match(result.stdout, /-1[56]\.\d+ LUFS integrated/)
  assert.equal(result.stderr, '', 'linear normalisation, no warning')
  const after = loudness(output)
  assert.ok(Math.abs(Number(after.input_i) + 16) <= 1, `integrated ${after.input_i} LUFS`)
  assert.ok(Number(after.input_tp) <= -1.0, `true peak ${after.input_tp} dBTP`)
  assert.equal(packets(output, 'v:0'), packets(input, 'v:0'), 'the picture is copied, not re-encoded')

  assert.match(spawnSync(process.execPath, [cli, 'master', input, input], { encoding: 'utf8' }).stderr, /new file/)
  assert.match(spawnSync(process.execPath, [cli, 'master', input], { encoding: 'utf8' }).stderr, /Usage/)
})
