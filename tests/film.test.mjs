import assert from 'node:assert/strict'
import { test } from 'node:test'
import { beat, createFilm } from '@lakeshore-labs/video-vibe/film'
import { createTimeline } from '@lakeshore-labs/video-vibe/timeline'

test('an audience cut uses the selected voice and overlaps adjacent beats', async () => {
  const clip = beat('demo', 'Product demo', 'A full line.', () => [], [], {short: 'Short.'})
  const { lists, metadata } = createFilm({ video: 'tour', beats: {demo: clip}, versions: {tour: ['demo', 'demo:short']},
    fps: 30, overlap: 5, musicTail: 1, length: () => 60 })
  assert.deepEqual(lists.tour.map(b => b.line), ['A full line.', 'Short.'])
  const words = [{text: 'Short.', start: 0, end: 0.5, type: 'word'}]
  const assets = new Map([
    ['tts/tour/demo.short-00000001.mp3', ''],
    ['tts/tour/demo.short-00000001.json', {text: 'Short.', words, seconds: 0.5, provider: 'say', voice: 'v', made: '2026-01-01T00:00:00.000Z'}],
    ['tts/tour/takes.json', {'demo.short': 'demo.short-00000001'}],
  ])
  const {durationInFrames, props} = await metadata({version: 'tour', recs: {}, voices: [], music: []},
    path => assets.has(path), async path => assets.get(path))
  assert.equal(durationInFrames, 115)
  assert.deepEqual(props.voices, [null, words])
})

test('narration follows the project frame rate and the phrase cue within its shot', () => {
  const timing = createTimeline({fps: 30, overlap: 3, cue: {lead: 0, breath: 0, afterPhrase: 0, pad: 0, wordSec: 0.3}})
  const scene = timing.timeline([{len: 30, el: null, say: [{at: 10, say: 'Hi'}]}], 'Hi',
    [{type: 'word', text: 'Hi', start: 0, end: 0.5}])
  assert.equal(scene.slices[0].from, 10)
  assert.equal(timing.partsLength(scene.parts), 25)
})

test('the evidence hold freezes the final picture without an exit across voice durations', () => {
  const timing = createTimeline({fps: 20, overlap: 4, cue: {lead: 0, breath: 0, afterPhrase: 0, pad: 0, wordSec: 0.3}})
  const part = { len: 24, endHoldFrames: 12, say: 'Proof', el: null }
  for (const [duration, expected] of [[0.5, 36], [3, 60]]) {
    const { parts } = timing.timeline([part], 'Proof', [{ text: 'Proof', type: 'word', start: 0, end: duration }])
    assert.equal(parts[0].len, expected)
    assert.equal(parts[0].freezeAt, 23)
    assert.equal(parts[0].exit, 'none')
  }
  assert.equal(timing.timeline([{ ...part, endHoldFrames: 0 }], '').parts[0].len, 24)
  assert.throws(() => timing.timeline([{ ...part, endHoldFrames: -1 }], ''), /endHoldFrames/)
})
