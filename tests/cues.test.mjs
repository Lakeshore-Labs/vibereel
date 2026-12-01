// The cue resolver: say phrases matched to voice-over word timings (GitHub issue #6).
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createTimeline, tokens } from '../src/timeline.ts'

const timing = createTimeline({ fps: 10, overlap: 0, cue: { lead: 0, breath: 0, afterPhrase: 0, pad: 0, wordSec: 0.3 } })
const said = (...texts) => texts.map((text, i) => ({ text, type: 'word', start: i, end: i + 0.5 }))

test('numbers, ordinals, decimals and symbols compare by how they are said', () => {
  assert.deepEqual(tokens('We checked 99 tables.'), tokens('we checked ninety-nine tables'))
  assert.deepEqual(tokens('1,200 rows in 3.5 s'), tokens('one thousand two hundred rows in three point five s'))
  assert.deepEqual(tokens('the 21st run, 100% & done'), tokens('the twenty-first run, one hundred percent and done'))
  assert.deepEqual(tokens('It’s 2nd'), tokens("its second"))
  assert.deepEqual(tokens('7 tables'), ['seven', 'tables'])
})

test('a phrase written in digits matches a voice-over that spelled the number out, and the reverse', () => {
  const parts = [{ len: 10, el: null, say: 'We checked 99 tables.' }, { len: 10, el: null, say: 'All passed.' }]
  const heard = said('We', 'checked', 'ninety-nine', 'tables.', 'All', 'passed.')
  const { slices } = timing.timeline(parts, 'We checked 99 tables. All passed.', heard, 'audit')
  assert.equal(slices.length, 2)
  assert.ok(slices.every((s) => !s.est))
  assert.deepEqual(slices[0].words.map((w) => w.text.trim()), ['We', 'checked', 'ninety-nine', 'tables.'])
  assert.equal(slices[1].a, 4)

  const spelled = [{ len: 10, el: null, say: 'Ninety-nine tables.' }]
  const digits = timing.timeline(spelled, 'Ninety-nine tables.', said('99', 'tables.'), 'audit')
  assert.deepEqual(digits.slices[0].words.map((w) => w.text.trim()), ['99', 'tables.'])
})

test('a phrase the voice-over does not say fails loudly, naming the beat and the phrase', () => {
  const parts = [{ len: 10, el: null, say: 'We checked 98 tables.' }]
  assert.throws(() => timing.timeline(parts, 'We checked 98 tables.', said('We', 'checked', 'ninety-nine', 'tables.'), 'audit:short'),
    /audit:short: the say phrase "We checked 98 tables\." is not in the voice-over \(heard "We checked ninety-nine tables\."\)/)
  assert.throws(() => timing.timeline(parts, 'We checked 98 tables.', said('We', 'checked'), 'audit'),
    /audit: the say phrase "We checked 98 tables\." is not in the voice-over/)
})

test('say phrases that do not cover the line fail loudly instead of dropping the voice', () => {
  const parts = [{ len: 10, el: null, say: 'Upload a PDF.' }, { len: 10, el: null, say: 'It is embedded.' }]
  assert.throws(() => timing.timeline(parts, 'Upload a PDF. It is chunked and embedded.', null, 'docs'),
    /docs: the say phrase "It is embedded\." does not continue the line .* after "upload a pdf"/)
  assert.throws(() => timing.timeline(parts.slice(0, 1), 'Upload a PDF. It is embedded.', null, 'docs'),
    /docs: the say phrases stop at "upload a pdf" and miss the rest/)
  // Covered, but not voiced yet: timed from the line at wordSec a word, without audio.
  const { slices } = timing.timeline(parts, 'Upload a PDF. It is embedded.', null, 'docs')
  assert.deepEqual(slices.map((s) => [s.est, Math.round(s.b * 10)]), [[true, 9], [true, 9]])
})

test('wordSpans gives each spoken word its frames in the beat, for the music to duck under', () => {
  const parts = [{ len: 10, el: null, say: 'Two words.' }, { len: 10, el: null, say: 'Three more words.' }]
  const heard = said('Two', 'words.', 'Three', 'more', 'words.')
  const { slices } = timing.timeline(parts, 'Two words. Three more words.', heard, 'duck')
  const spans = timing.wordSpans(slices)
  assert.equal(spans.length, 5)
  // Each word lasts 0.5 s (5 frames at 10 fps) and starts a second after the one before it within its phrase.
  for (const [a, b] of spans) assert.ok(Math.abs(b - a - 5) < 1e-9, `${a}-${b}`)
  assert.deepEqual(spans.slice(0, 2).map(([a]) => a - spans[0][0]), [0, 10])
  assert.equal(spans[0][0], slices[0].from)
  assert.equal(spans[2][0], slices[1].from)
  // Unvoiced (estimated) phrases have no words to duck under.
  assert.deepEqual(timing.wordSpans(timing.timeline(parts, 'Two words. Three more words.', null, 'duck').slices), [])
})
