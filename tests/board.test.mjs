import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, utimesSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { test } from 'node:test'
import { vibereel } from './cli.mjs'

// A film at the cut: its handoff files, the cut's timeline and stills, a take and a style frame.
function film() {
  const dir = mkdtempSync(path.join(tmpdir(), 'vibereel-board-'))
  const write = (file, text) => {
    mkdirSync(path.dirname(path.join(dir, file)), { recursive: true })
    writeFileSync(path.join(dir, file), text)
  }
  const handoff = (stage, status, body = '') => `---\nstage: ${stage}\nstatus: ${status}\n---\n\n${body}`
  write('vibereel.config.yaml', '')
  write('videos/launch/brief.md', handoff('research', 'approved', [
    '# launch: brief', '', '## Audience', '', 'Teams who ship **weekly**.', '', '## Pitch', '', 'Ship it in `one` step.', '',
    '## Positioning', '', '### The statement the film leaves', '', '**Ship on Friday without fear.**', '',
    '### (b) What they do instead', '', '| What a team does today | What it costs |', '| --- | --- |', '| Manual release | A day |', '',
    '### (d) Feature, benefit, proof', '', '| Feature | Benefit | Proof |', '| --- | --- | --- |', '| One command | Less to learn | README.md:1 |', '',
  ].join('\n')))
  write('videos/launch/facts.md', handoff('research', 'approved'))
  write('videos/launch/script.md', handoff('script', 'ready', [
    '# launch: script', '', '## Beats', '', '### hook (0-3 s): kept', '', '- Screen: kept. The release page, all green. Direct may hold it longer.', '- VO: Ship it.', '- On screen: `Green on Friday` (kept)', '',
    '### end', '', '- Screen: the logo.', '- VO: Done.', '- On screen: launch.dev', '',
  ].join('\n')))
  write('videos/launch/storyboard.md', handoff('direct', 'ready', '| Beat | Component |\n|---|---|\n| hook, **kept** | x |\n| end | y |\n'))
  write('videos/launch/frames.md', handoff('frames', 'ready', '| Frame | PNG | Beat |\n|---|---|---|\n| 10 | out/review/launch/frames/10.png | hook, frame 10 |\n'))
  write('videos/launch/narration.yaml', 'hook: Ship it.\nend: Done.\n')
  write('out/launch.preview.json', JSON.stringify({ fps: 30, segments: [{ beat: 'hook', startFrame: 0 }, { beat: 'end', startFrame: 90 }] }))
  write('out/review/launch/index.json', JSON.stringify([{ frame: 0 }, { frame: 45 }, { frame: 95 }, { frame: 149 }]))
  for (const f of ['0', '45', '95', '149', 'sheet-1', 'frames/10']) write(`out/review/launch/${f}.png`, 'png')
  write('out/footage/hook-30.png', 'png')
  write('out/launch.mp4', 'mp4')
  return dir
}

const snapshotData = (dir) => {
  const run = vibereel(['board', 'launch', '--snapshot', 'board.html'], dir)
  assert.equal(run.status, 0, run.stderr)
  const html = readFileSync(path.join(dir, 'board.html'), 'utf8')
  return JSON.parse(/window\.__BOARD__=(.*?)<\/script>/su.exec(html)[1])
}

test('board reads the film into one page: brief, beats, stills, where it stands', () => {
  const dir = film()
  try {
    const board = snapshotData(dir)
    assert.equal(board.statement, 'Ship on Friday without fear.')
    assert.deepEqual(board.fields.map((f) => [f.label, f.text]), [['Audience', 'Teams who ship weekly.'], ['Pitch', 'Ship it in one step.']])
    assert.deepEqual(board.tables.map((t) => [t.label, t.rows.length]), [['What they do today, and what it costs', 1], ['Feature, benefit, proof', 1]])
    const [hook, end] = board.beats
    assert.deepEqual([hook.id, hook.start, hook.end, hook.vo, hook.onScreen], ['hook', 0, 3, 'Ship it.', 'Green on Friday'])
    // The shot without the pipeline's notes ("kept.", what direct may do).
    assert.equal(hook.shot, 'The release page, all green.')
    assert.deepEqual(hook.cut.map((s) => s.frame), [0, 45])
    assert.deepEqual(hook.take.map((s) => s.path), ['out/footage/hook-30.png'])
    assert.deepEqual(hook.storyboard.map((s) => s.path), ['out/review/launch/frames/10.png'])
    assert.ok(hook.cut[0].src.startsWith('data:image/'))
    assert.deepEqual([end.start, end.end, end.cut.map((s) => s.frame)], [3, 5, [95, 149]])
    assert.equal(end.studio, 'http://localhost:3000/launch-beat-end')
    assert.equal(board.studio, 'http://localhost:3000/launch')
    // Script, storyboard and style frames wait on the user together.
    assert.equal(board.standing.line, 'Waiting on you: approve the script, the storyboard and the style frames.')
    assert.equal(board.standing.detail, 'Approved so far: the brief.')
    assert.equal(board.standing.finished, false)
    assert.equal(board.film.path, 'out/launch.mp4')
    // No preview render, whose timeline the beats' times are: no stretch of a render for a beat.
    assert.equal(board.preview, undefined)
    assert.ok(board.snapshot)
    // A snapshot has no live player: it shows the stills and the MP4.
    assert.equal(board.player, undefined)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('board says where the film stands in one line, even when a step before the last approvals is reopened', () => {
  const dir = film()
  try {
    const handoff = (stage, status) => `---\nstage: ${stage}\nstatus: ${status}\n---\n`
    const write = (file, text) => writeFileSync(path.join(dir, 'videos/launch', file), text)
    write('script.md', readFileSync(path.join(dir, 'videos/launch/script.md'), 'utf8').replace('status: ready', 'status: approved'))
    for (const [file, stage] of [['footage.md', 'footage'], ['build.md', 'build'], ['critique.md', 'critique'], ['finish.md', 'finish']]) write(file, handoff(stage, 'approved'))
    // The storyboard changed after the cut was made: later approvals no longer hold.
    const later = new Date(Date.now() + 60_000)
    utimesSync(path.join(dir, 'videos/launch/storyboard.md'), later, later)
    const board = snapshotData(dir)
    assert.equal(board.standing.line, 'Waiting on you: approve the storyboard and the style frames.')
    assert.equal(board.standing.detail, 'Approved so far: the brief and the script. The last rendered cut was made before the storyboard changed.')
    assert.equal(board.film.final, false)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('board Send appends edits and notes to feedback.md, for the role that owns each', async () => {
  const dir = film()
  const port = 4400 + Math.floor(Math.random() * 500)
  const server = spawn(process.execPath, [path.resolve('scripts/cli.mjs'), 'board', 'launch', '--port', String(port)], { cwd: dir, env: { PATH: process.env.PATH } })
  try {
    await new Promise((resolve, reject) => {
      server.stdout.on('data', (d) => { if (String(d).includes('http://localhost')) resolve() })
      server.on('exit', (code) => reject(new Error(`board exited ${code}`)))
    })
    const base = `http://127.0.0.1:${port}`
    const data = await (await fetch(`${base}/api/board`)).json()
    assert.match(data.beats[0].cut[0].src, /^\/file\/out\/review\/launch\/0\.png\?v=/u)
    // No Remotion installed here, so nothing to play live: the board shows the rendered MP4.
    assert.equal(data.player, undefined)
    assert.equal((await fetch(`${base}/file/videos/launch/brief.md`)).status, 404)
    const range = await fetch(`${base}/file/out/launch.mp4`, { headers: { range: 'bytes=1-2' } })
    assert.deepEqual([range.status, await range.text()], [206, 'p4'])

    const post = (body) => fetch(`${base}/api/feedback`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
    assert.equal((await post([{ target: { kind: 'beat', beat: 'hook', part: 'vo' } }])).status, 400)
    const sent = await post([
      { target: { kind: 'beat', beat: 'hook', part: 'vo' }, before: 'Ship it on Friday.', after: 'Ship it on Monday.' },
      { target: { kind: 'beat', beat: 'end', part: 'cut', still: 'out/review/launch/95.png', frame: 95 }, note: 'Hold the logo longer.' },
    ])
    assert.equal(sent.status, 200)
    const feedback = readFileSync(path.join(dir, 'videos/launch/feedback.md'), 'utf8')
    assert.match(feedback, /^---\nstage: feedback\nstatus: open\n---/u)
    assert.match(feedback, /## 1\. beat hook, voice-over \(narration\.yaml\)\n\n- Owner: script\n- Change: "Friday\." to "Monday\."/u)
    assert.match(feedback, /## 2\. beat end, cut, frame 95 \(out\/review\/launch\/95\.png\)\n\n- Owner: build\n- Note: Hold the logo longer\./u)
    assert.ok(existsSync(path.join(dir, 'videos/launch/narration.yaml')))
    assert.equal(readFileSync(path.join(dir, 'videos/launch/narration.yaml'), 'utf8'), 'hook: Ship it.\nend: Done.\n')
  } finally {
    server.kill()
    rmSync(dir, { recursive: true, force: true })
  }
})
