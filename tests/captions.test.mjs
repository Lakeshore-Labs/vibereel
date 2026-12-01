import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { test } from 'node:test'
import { wordsFromAlignment } from '../scripts/alignment.mjs'
import { toWebVtt, wordsToCaptions } from '../scripts/captions.mjs'
import * as serializers from '@elevenlabs/elevenlabs-js/serialization/index.js'

// The raw API response, as the SDK hands it to the voice script.
const fixture = serializers.AudioWithTimestampsResponse.parseOrThrow({audio_base64: '',
  ...JSON.parse(readFileSync(new URL('./fixtures/elevenlabs-with-timestamps.json', import.meta.url)))}, {unrecognizedObjectKeys: 'strip'})

test('voice timings become @remotion/captions Captions and WebVTT cues', () => {
  const captions = wordsToCaptions(wordsFromAlignment(fixture))
  assert.deepEqual(Object.keys(captions[0]).sort(), ['confidence', 'endMs', 'startMs', 'text', 'timestampMs'])
  assert.equal(captions[0].text, 'We')
  assert.equal(captions[2].text, ' 99')
  assert.equal(captions.at(-1).pageBreakAfter, true)
  const vtt = toWebVtt(captions)
  assert.match(vtt, /^WEBVTT\n\n1\n00:00:00\.000 --> 00:00:02\.\d{3}\nWe checked 99 tables in 3\.5 seconds\.\n$/)
})

test('cues break at sentence ends and pauses, and escape markup', () => {
  const w = (text, start, end) => ({ text, start, end, type: 'word' })
  const vtt = toWebVtt(wordsToCaptions([w('A', 0, 0.2), w('<b>', 0.2, 0.4), w('&', 0.4, 0.5), w('done.', 0.5, 1), w('Next', 1.1, 1.4), w('one', 3, 3.5)]))
  assert.equal(vtt, 'WEBVTT\n\n1\n00:00:00.000 --> 00:00:01.000\nA &lt;b&gt; &amp; done.\n\n2\n00:00:01.100 --> 00:00:01.400\nNext\n\n3\n00:00:03.000 --> 00:00:03.500\none\n')
})

test('video-vibe captions writes public/<id>/captions.vtt for a beat or a variant', (t) => {
  const project = mkdtempSync(path.join(tmpdir(), 'film-captions-'))
  t.after(() => rmSync(project, { recursive: true, force: true }))
  mkdirSync(path.join(project, 'public/intro'), { recursive: true })
  writeFileSync(path.join(project, 'public/intro/transcript.short.json'), JSON.stringify({ text: 'Hello there.', words: [
    { text: 'Hello', start: 0.1, end: 0.4, type: 'word' }, { text: 'there.', start: 0.45, end: 0.9, type: 'word' }] }))
  const run = (...args) => spawnSync(process.execPath, ['scripts/cli.mjs', 'captions', ...args, '--project', project], { cwd: new URL('../', import.meta.url), encoding: 'utf8' })
  const made = run('intro:short')
  assert.equal(made.status, 0, made.stderr)
  assert.equal(readFileSync(path.join(project, 'public/intro/captions.short.vtt'), 'utf8'), 'WEBVTT\n\n1\n00:00:00.100 --> 00:00:00.900\nHello there.\n')
  const missing = run('intro')
  assert.equal(missing.status, 1)
  assert.match(missing.stderr, /intro: no voice timings at public\/intro\/transcript\.json\. Run video-vibe voice/)
})
