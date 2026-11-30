import assert from 'node:assert/strict'
import { test } from 'node:test'
import { beat, createFilm } from '../src/film.ts'
import { createTimeline } from '../src/timeline.ts'

test('an audience cut uses the selected voice and overlaps adjacent beats', async () => {
  const clip = beat('demo', 'Product demo', 'A full line.', () => [], [], {short: 'Short.'})
  const { lists, metadata } = createFilm({ beats: {demo: clip}, versions: {tour: ['demo', 'demo:short']},
    fps: 30, overlap: 5, musicTail: 1, length: () => 60 })
  assert.deepEqual(lists.tour.map(b => b.line), ['A full line.', 'Short.'])
  const assets = new Map([
    ['demo/vo.short.mp3', ''],
    ['demo/vo.short.json', {text: 'Short.'}],
    ['demo/transcript.short.json', {words: [{text: 'Short.', start: 0, end: 0.5, type: 'word'}]}],
  ])
  const {durationInFrames, props} = await metadata({version: 'tour', recs: {}, voices: [], music: []},
    path => assets.has(path), async path => assets.get(path))
  assert.equal(durationInFrames, 115)
  assert.deepEqual(props.voices, [null, assets.get('demo/transcript.short.json').words])
})

test('narration follows the project frame rate and the phrase cue within its shot', () => {
  const timing = createTimeline({fps: 30, overlap: 3, cue: {lead: 0, breath: 0, afterPhrase: 0, pad: 0, wordSec: 0.3}})
  const scene = timing.timeline([{len: 30, el: null, say: [{at: 10, say: 'Hi'}]}], 'Hi',
    [{type: 'word', text: 'Hi', start: 0, end: 0.5}])
  assert.equal(scene.slices[0].from, 10)
  assert.equal(timing.partsLength(scene.parts), 25)
})
