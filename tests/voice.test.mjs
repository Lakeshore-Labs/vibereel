import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, readdirSync, rmSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { execFileSync, spawnSync } from 'node:child_process'
import { test } from 'node:test'
import { wordsFromAlignment } from '../scripts/alignment.mjs'

const paid = {id: 'demo', name: 'Demo', model: 'test', settings: {}}

function film(t, voice = paid) {
  const project = mkdtempSync(path.join(tmpdir(), 'film-test-'))
  t.after(() => rmSync(project, { recursive: true, force: true }))
  mkdirSync(path.join(project, 'beats/intro'), { recursive: true })
  writeFileSync(path.join(project, 'brand.json'), JSON.stringify({voice}))
  writeFileSync(path.join(project, 'beats/intro/vo.txt'), 'Hello')
  writeFileSync(path.join(project, 'beats/intro/vo.short.txt'), 'Hi')
  const mock = path.join(project, 'speech.mjs')
  const run = (args = [], env = {}, handler = "() => { throw new Error('unexpected network call') }") => {
    writeFileSync(mock, `globalThis.fetch = ${handler}`)
    return spawnSync(process.execPath, ['--import', mock, 'scripts/cli.mjs', 'voice', project, ...args], {
      cwd: new URL('../', import.meta.url), encoding: 'utf8', env: {...process.env, ELEVENLABS_API_KEY: '', ...env},
    })
  }
  return {project, out: path.join(project, 'public/intro'), run}
}

// The with-timestamps response: the "audio" is the line itself, and each character lasts 0.1 s.
const speech = `async (url, options) => {
  if (!url.includes('/with-timestamps')) throw new Error('unexpected endpoint ' + url)
  const {text} = JSON.parse(options.body)
  const characters = [...text]
  return Response.json({
    audio_base64: Buffer.from(text).toString('base64'),
    alignment: {characters, character_start_times_seconds: characters.map((_, i) => i / 10), character_end_times_seconds: characters.map((_, i) => (i + 1) / 10)},
  }, {headers: {'history-item-id': 'hist-' + text.length}})
}`

test('voice generates independent takes for a beat and its alternate line, then reuses both offline', (t) => {
  const {out, run} = film(t)
  const first = run([], {ELEVENLABS_API_KEY: 'test'}, speech)
  assert.equal(first.status, 0, first.stderr)
  assert.deepEqual(readdirSync(out).sort(), ['transcript.json','transcript.short.json','vo.json','vo.mp3','vo.short.json','vo.short.mp3'])
  assert.equal(readFileSync(path.join(out, 'vo.mp3'), 'utf8'), 'Hello')
  assert.equal(readFileSync(path.join(out, 'vo.short.mp3'), 'utf8'), 'Hi')
  const cached = run()
  assert.equal(cached.status, 0, cached.stderr)
})

test('running draft over a film keeps finished paid and legacy takes for unchanged lines', t => {
  const {out, run} = film(t)
  assert.equal(run([], {ELEVENLABS_API_KEY: 'test'}, speech).status, 0)
  const legacy = path.join(out, 'vo.json')
  const meta = JSON.parse(readFileSync(legacy))
  delete meta.provider
  writeFileSync(legacy, JSON.stringify(meta))
  const files = () => readdirSync(out).map(file => readFileSync(path.join(out, file)))
  const before = files()
  const draft = run(['--draft'], {PATH: ''})
  assert.equal(draft.status, 0, draft.stderr)
  assert.deepEqual(files(), before)
})

test('draft measures each sentence, including an unpunctuated tail, and caches a variant offline', (t) => {
  const {project, out, run} = film(t, null)
  const line = 'A word. Three more words'
  writeFileSync(path.join(project, 'beats/intro/vo.short.txt'), line)
  // Substitute a one-second tone for each utterance so the timing assertion is portable.
  writeFileSync(path.join(project, 'say'), `#!/bin/sh
while [ "$1" != "-o" ]; do shift; done
exec ffmpeg -v error -f lavfi -i sine=frequency=440:sample_rate=22050 -t 1 "$2"
`, {mode: 0o755})
  const args = ['intro:short', '--draft']
  const env = {PATH: project + path.delimiter + process.env.PATH}
  const voiced = run(args, env)
  assert.equal(voiced.status, 0, voiced.stderr)
  assert.match(voiced.stdout, /0 credits/)
  const json = (name) => JSON.parse(readFileSync(path.join(out, name)))
  const {words} = json('transcript.short.json')
  assert.deepEqual(words.map(w => w.text), ['A', 'word.', 'Three', 'more', 'words'])
  assert.ok(words.every(w => w.type === 'word' && w.end > w.start))
  assert.ok(words[0].end < words[1].end - words[1].start)
  assert.equal(words[1].end, 1)
  assert.ok(words[2].start >= 1)
  assert.ok(Math.abs(words.at(-1).end - words[2].start - 1) < 1e-6)
  const metadata = json('vo.short.json')
  assert.equal(metadata.text, line)
  assert.match(metadata.voice, /say/i)
  assert.equal(metadata.seconds, words.at(-1).end)
  assert.equal(existsSync(path.join(out, 'vo.mp3')), false)
  const audio = path.join(out, 'vo.short.mp3')
  const probe = JSON.parse(execFileSync('ffprobe', ['-v','error','-show_entries','stream=codec_name:format=duration','-of','json',audio]))
  assert.equal(probe.streams[0].codec_name, 'mp3')
  assert.ok(Math.abs(Number(probe.format.duration) - metadata.seconds) < 0.1)
  const cached = run(args, {PATH: ''})
  assert.equal(cached.status, 0, cached.stderr)
  assert.match(cached.stdout, /unchanged/)
  const changed = run(args, {PATH: '', SAY_RATE: '200'})
  assert.equal(changed.status, 1)
  assert.match(changed.stderr, /macOS.*say|say.*macOS/)
  assert.equal(json('vo.short.json').made, metadata.made)
  writeFileSync(path.join(project, 'brand.json'), JSON.stringify({voice: paid}))
  const live = run(['intro:short'], {ELEVENLABS_API_KEY: 'test'}, speech)
  assert.equal(live.status, 0, live.stderr)
  assert.notEqual(json('vo.short.json').made, metadata.made)
  assert.equal(readFileSync(audio, 'utf8'), line)
})

test('paid voice errors explain how to fix a library voice without leaking a stack', (t) => {
  const {out, run} = film(t)
  const denied = run(['intro'], {ELEVENLABS_API_KEY: 'test'}, `() => Response.json(
    {detail:{status:'payment_required', message:'Library voices need a paid account'}}, {status:402})`)
  assert.equal(denied.status, 1)
  assert.match(denied.stderr, /demo/)
  assert.match(denied.stderr, /402/)
  assert.match(denied.stderr, /brand\.json/)
  assert.match(denied.stderr, /--draft/)
  assert.doesNotMatch(denied.stderr, /\n\s+at /)
  assert.equal(existsSync(path.join(out, 'vo.json')), false)
})

test('preflight checks voice visibility and plan entitlement without creating a take', (t) => {
  const {out, run} = film(t)
  const metadata = `(url, options) => {
    if ((options.method ?? 'GET') !== 'GET' || options.headers['xi-api-key'] !== 'test') throw new Error('bad preflight')
    if (url.endsWith('/voices/demo')) return Response.json({voice_id:'demo', available_for_tiers:['creator']})
    if (url.endsWith('/user/subscription')) return Response.json({tier:process.env.TEST_TIER})
    throw new Error('unexpected endpoint')
  }`
  const check = (tier) => run(['--preflight'], {ELEVENLABS_API_KEY:'test',TEST_TIER:tier}, metadata)
  const pass = check('creator')
  assert.equal(pass.status, 0, pass.stderr)
  assert.match(pass.stdout, /demo/)
  assert.equal(existsSync(out), false)
  const fail = check('free')
  assert.equal(fail.status, 1)
  assert.match(fail.stderr, /free/)
  assert.match(fail.stderr, /demo/)
  assert.match(fail.stderr, /brand\.json/)
  assert.equal(existsSync(out), false)
})

test('preflight catches a visible community voice on a free account', (t) => {
  const {run} = film(t)
  const handler = `(url) => {
    if (url.endsWith('/voices/demo')) return Response.json({voice_id:'demo'})
    if (url.endsWith('/user/subscription')) return Response.json({tier:'free'})
    const query = new URL(url).searchParams
    if (query.get('voice_type') === 'community' && query.get('voice_ids') === 'demo') {
      return Response.json({voices:[{voice_id:'demo'}]})
    }
    throw new Error('unexpected request')
  }`
  const result = run(['--preflight'], {ELEVENLABS_API_KEY:'test'}, handler)
  assert.equal(result.status, 1)
  assert.match(result.stderr, /library voice demo requires a paid API plan/)
})

test('a failed speech request leaves the complete previous take available for a retry', (t) => {
  const {project, out, run} = film(t)
  const env = {ELEVENLABS_API_KEY: 'test'}
  assert.equal(run(['intro'], env, speech).status, 0)
  const snapshot = () => readdirSync(out).map(f => [f, readFileSync(path.join(out, f))])
  const previous = snapshot()
  writeFileSync(path.join(project, 'beats/intro/vo.txt'), 'Updated narration')
  const retry = run(['intro'], env, `() => Response.json({detail:{status:'missing_permissions'}}, {status:403})`)
  assert.equal(retry.status, 1)
  assert.match(retry.stderr, /voice demo/)
  assert.match(retry.stderr, /text-to-speech permission/)
  assert.deepEqual(snapshot(), previous)
})

test('word timings come from the alignment keyed to the script, digits included', () => {
  const response = JSON.parse(readFileSync(new URL('./fixtures/elevenlabs-with-timestamps.json', import.meta.url)))
  const words = wordsFromAlignment(response)
  assert.deepEqual(words.map(w => w.text), ['We', 'checked', '99', 'tables', 'in', '3.5', 'seconds.'])
  assert.ok(words.every(w => w.type === 'word' && w.end > w.start))
  assert.ok(words.every((w, i) => !i || w.start >= words[i - 1].end))
  const ninetyNine = words[2]
  assert.ok(ninetyNine.end - ninetyNine.start > 0.3, 'the spoken "ninety-nine" spans the digits')
  // Without the original alignment, the normalized one still gives timed words.
  assert.equal(wordsFromAlignment({normalized_alignment: response.normalized_alignment}).length, 7)
  assert.throws(() => wordsFromAlignment({}), /no character alignment/)
})

test('punctuation-only runs join the word before them', () => {
  const characters = [...'Fast — and cheap']
  const words = wordsFromAlignment({alignment: {characters, character_start_times_seconds: characters.map((_, i) => i), character_end_times_seconds: characters.map((_, i) => i + 1)}})
  assert.deepEqual(words.map(w => [w.text, w.start, w.end]), [['Fast —', 0, 6], ['and', 7, 10], ['cheap', 11, 16]])
})

test('paid voice writes aligned words and the history item, and --restore downloads the audio again for free', (t) => {
  const {out, run} = film(t)
  assert.equal(run(['intro'], {ELEVENLABS_API_KEY: 'test'}, speech).status, 0)
  const meta = JSON.parse(readFileSync(path.join(out, 'vo.json')))
  assert.equal(meta.history, 'hist-5')
  assert.equal(meta.seconds, 0.5)
  assert.deepEqual(JSON.parse(readFileSync(path.join(out, 'transcript.json'))).words, [{text: 'Hello', start: 0, end: 0.5, type: 'word'}])
  rmSync(path.join(out, 'vo.mp3'))
  const restored = run(['--restore', 'intro'], {ELEVENLABS_API_KEY: 'test'}, `(url, options) => {
    if (!url.endsWith('/v1/history/hist-5/audio') || (options?.method ?? 'GET') !== 'GET') throw new Error('unexpected ' + url)
    return new Response('Hello again')
  }`)
  assert.equal(restored.status, 0, restored.stderr)
  assert.match(restored.stdout, /0 credits/)
  assert.equal(readFileSync(path.join(out, 'vo.mp3'), 'utf8'), 'Hello again')
  assert.deepEqual(JSON.parse(readFileSync(path.join(out, 'vo.json'))), meta)
  const missing = run(['--restore', 'intro:short'], {ELEVENLABS_API_KEY: 'test'})
  assert.equal(missing.status, 1)
  assert.match(missing.stderr, /no ElevenLabs history item/)
})
