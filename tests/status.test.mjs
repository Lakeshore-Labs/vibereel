import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { test } from 'node:test'
import { vibereel } from './cli.mjs'

const handoff = (stage, status, extra = '', body = '') => `---\nstage: ${stage}\nstatus: ${status}\n${extra}---\n\n${body}`

// vibereel status reads the handoff files' headers (docs/pipeline.md) and says what happens next.
test('status walks the pipeline from the handoff files', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'vibereel-status-'))
  const film = path.join(dir, 'videos', 'launch')
  const write = (file, text) => writeFileSync(path.join(film, file), text)
  const next = () => {
    const run = vibereel(['status', 'launch'], dir)
    assert.equal(run.status, 0, run.stderr)
    return /next: +(.*)/.exec(run.stdout)[1]
  }
  try {
    writeFileSync(path.join(dir, 'vibereel.config.yaml'), '')
    mkdirSync(film, { recursive: true })
    assert.match(vibereel(['status'], dir).stdout, /No film in the pipeline yet/)
    assert.equal(next(), 'start research')
    write('brief.md', handoff('research', 'draft', '', '# Brief\n\n## Questions\n\nWhich account do we record?\n'))
    write('facts.md', handoff('research', 'ready'))
    assert.equal(next(), 'waits for you: answer the questions in brief.md, facts.md')
    write('brief.md', handoff('research', 'ready'))
    assert.equal(next(), 'waits for you: approve brief.md, facts.md (the gate on the brief)')
    write('brief.md', handoff('research', 'approved'))
    write('facts.md', handoff('research', 'approved'))
    // Script, storyboard and style frames run one after another, then wait for one approval together.
    write('script.md', handoff('script', 'ready'))
    assert.equal(next(), 'start direct')
    write('storyboard.md', handoff('direct', 'ready'))
    assert.equal(next(), 'start build (style frames)')
    write('frames.md', handoff('frames', 'ready'))
    assert.equal(next(), 'waits for you: approve script.md, storyboard.md, frames.md (the gate on the script and storyboard)')
    for (const [file, stage] of [['script.md', 'script'], ['storyboard.md', 'direct'], ['frames.md', 'frames']]) write(file, handoff(stage, 'approved'))
    assert.equal(next(), 'start footage')
    write('footage.md', handoff('footage', 'ready'))
    assert.equal(next(), 'check footage.md and approve it')
    write('footage.md', handoff('footage', 'approved'))
    // The critique loop: at most three rounds.
    write('build.md', handoff('build', 'ready', 'round: 1\n'))
    assert.equal(next(), 'start critique (round 1)')
    write('critique.md', handoff('critique', 'ready', 'round: 1\n'))
    assert.equal(next(), 'start build to fix critique.md (round 2)')
    write('build.md', handoff('build', 'ready', 'round: 3\n'))
    write('critique.md', handoff('critique', 'ready', 'round: 3\n'))
    assert.equal(next(), 'waits for you: critique.md still lists defects after 3 rounds')
    write('critique.md', handoff('critique', 'approved', 'round: 3\n'))
    assert.equal(next(), 'critique passed: approve build.md')
    write('build.md', handoff('build', 'approved', 'round: 3\n'))
    assert.equal(next(), 'start finish')
    write('finish.md', handoff('finish', 'ready'))
    assert.equal(next(), 'waits for you: approve finish.md (the gate on spending)')
    write('finish.md', handoff('finish', 'approved'))
    assert.equal(next(), 'start finish: the user approved spending')
    write('finish.md', handoff('finish', 'approved', 'output: out/launch.mastered.mp4\n'))
    assert.equal(next(), 'done: out/launch.mastered.mp4')
    // A header that is not the stage's, or not valid, is named.
    write('build.md', handoff('critique', 'approved'))
    assert.match(vibereel(['status', 'launch'], dir).stderr, /build\.md says stage: critique/)
    write('build.md', handoff('build', 'done'))
    assert.match(vibereel(['status', 'launch'], dir).stderr, /build\.md's header is not valid: status/)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
