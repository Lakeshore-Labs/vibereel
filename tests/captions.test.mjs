import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { toWebVtt, wordsFromAlignment, wordsToCaptions } from '@lakeshore-labs/video-vibe/node'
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
