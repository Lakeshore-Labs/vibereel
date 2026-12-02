import assert from 'node:assert/strict'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { test } from 'node:test'
import { takeName, voice } from '@lakeshore-labs/vibereel/node'

test('a line two videos say is one take, adopted from a take made per video; with no key, voice reports every line and spends nothing', async () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'vibereel-voice-'))
  process.chdir(dir)
  delete process.env.ELEVENLABS_API_KEY
  const config = { id: 'v1', model: 'm', settings: { stability: 0.5 } }
  writeFileSync('vibereel.config.yaml', `voice: ${JSON.stringify(config)}\n`)
  for (const video of ['tour', 'teaser']) {
    mkdirSync(`videos/${video}`, { recursive: true })
    writeFileSync(`videos/${video}/narration.yaml`, 'intro: Every app, one box.\n' + (video === 'tour' ? 'close: Ask for the next one.\n' : ''))
  }
  const hash = takeName('Every app, one box.', config)
  mkdirSync('.vibereel/tts/tour', { recursive: true })
  writeFileSync(`.vibereel/tts/tour/intro-${hash}.mp3`, 'audio')
  writeFileSync(`.vibereel/tts/tour/intro-${hash}.json`, '{}')
  writeFileSync('.vibereel/tts/tour/takes.json', JSON.stringify({ intro: `intro-${hash}` }))
  const log = []
  const { log: print } = console
  console.log = (line) => log.push(line)
  try {
    await assert.rejects(voice([]), /^Error: 1 line to voice \(~21 credits\)\. ELEVENLABS_API_KEY is not set: add it to \.env/)
  } finally {
    console.log = print
  }
  assert.deepEqual(log.sort(), ['teaser/intro: unchanged', 'tour/close: to voice, 21 characters', 'tour/intro: unchanged'])
  assert.ok(existsSync(`.vibereel/tts/${hash}.mp3`))
  for (const video of ['tour', 'teaser']) assert.deepEqual(JSON.parse(readFileSync(`.vibereel/tts/${video}/takes.json`, 'utf8')), { intro: hash })
})
