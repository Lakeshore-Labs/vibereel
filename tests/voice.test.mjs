import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, readdirSync, rmSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { execFileSync, spawnSync } from 'node:child_process'
import { test } from 'node:test'
import { wordsFromAlignment } from '../scripts/alignment.mjs'
import * as serializers from '@elevenlabs/elevenlabs-js/serialization/index.js'

const paid = {id: 'demo', name: 'Demo', model: 'test', settings: {}}
const fixture = name => readFileSync(new URL(`./fixtures/${name}.json`, import.meta.url), 'utf8')
// A raw API response as the SDK returns it (camelCase), for code that takes the SDK's objects.
const sdk = raw => serializers.AudioWithTimestampsResponse.parseOrThrow({audio_base64: '', ...raw}, {unrecognizedObjectKeys: 'strip'})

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
    if ((options.method ?? 'GET') !== 'GET' || new Headers(options.headers).get('xi-api-key') !== 'test') throw new Error('bad preflight')
    if (url.endsWith('/voices/demo')) return Response.json({voice_id:'demo', available_for_tiers:['creator']})
    if (url.endsWith('/user/subscription')) return Response.json({...${fixture('elevenlabs-subscription')}, tier: process.env.TEST_TIER})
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
    if (url.endsWith('/user/subscription')) return Response.json({...${fixture('elevenlabs-subscription')}, tier: 'free'})
    const query = new URL(url).searchParams
    if (query.get('voice_type') === 'community' && query.get('voice_ids') === 'demo') {
      return Response.json({voices:[{voice_id:'demo'}], has_more: false, total_count: 1})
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
  const words = wordsFromAlignment(sdk(response))
  assert.deepEqual(words.map(w => w.text), ['We', 'checked', '99', 'tables', 'in', '3.5', 'seconds.'])
  assert.ok(words.every(w => w.type === 'word' && w.end > w.start))
  assert.ok(words.every((w, i) => !i || w.start >= words[i - 1].end))
  const ninetyNine = words[2]
  assert.ok(ninetyNine.end - ninetyNine.start > 0.3, 'the spoken "ninety-nine" spans the digits')
  // Without the original alignment, the normalized one still gives timed words.
  assert.equal(wordsFromAlignment({normalizedAlignment: sdk(response).normalizedAlignment}).length, 7)
  assert.throws(() => wordsFromAlignment({}), /no character alignment/)
})

test('punctuation-only runs join the word before them', () => {
  const characters = [...'Fast — and cheap']
  const words = wordsFromAlignment({alignment: {characters, characterStartTimesSeconds: characters.map((_, i) => i), characterEndTimesSeconds: characters.map((_, i) => i + 1)}})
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

// Pronunciation dictionary calls and speech, recorded to calls.json so a test can see what was sent.
const withDictionary = `async (url, options = {}) => {
  const {appendFileSync} = await import('node:fs')
  const body = options.body ? JSON.parse(options.body) : null
  appendFileSync(process.env.CALLS, JSON.stringify({url: String(url), body}) + '\\n')
  if (url.endsWith('/v1/pronunciation-dictionaries/add-from-rules')) {
    return Response.json({id: 'dict-1', name: body.name, created_by: 'me', creation_time_unix: 0, version_id: 'v1', version_rules_num: body.rules.length})
  }
  if (url.endsWith('/v1/pronunciation-dictionaries/dict-1/set-rules')) return Response.json({id: 'dict-1', version_id: 'v2', version_rules_num: body.rules.length})
  return (${speech})(url, options)
}`

test('pronunciations become a cached ElevenLabs dictionary on each speech request, re-voicing only lines they change', (t) => {
  const {project, run} = film(t, {...paid, pronunciations: [{string_to_replace: 'Hello', alias: 'Heh-low'}]})
  const calls = path.join(project, 'calls.jsonl')
  const sent = () => readFileSync(calls, 'utf8').trim().split('\n').map(line => JSON.parse(line))
  const env = {ELEVENLABS_API_KEY: 'test', CALLS: calls}
  const first = run([], env, withDictionary)
  assert.equal(first.status, 0, first.stderr)
  const [create, ...speak] = sent()
  assert.match(create.url, /add-from-rules$/)
  assert.deepEqual(create.body.rules, [{type: 'alias', string_to_replace: 'Hello', alias: 'Heh-low'}])
  assert.equal(speak.length, 2)
  for (const s of speak) assert.deepEqual(s.body.pronunciation_dictionary_locators, [{pronunciation_dictionary_id: 'dict-1', version_id: 'v1'}])
  const cache = JSON.parse(readFileSync(path.join(project, 'pronunciation.json')))
  assert.deepEqual(cache, {id: 'dict-1', versionId: 'v1', rules: [{string_to_replace: 'Hello', alias: 'Heh-low'}]})

  // Same rules: nothing to do, offline.
  assert.equal(run([], {ELEVENLABS_API_KEY: 'test'}).status, 0)

  // A changed alias replaces the dictionary's rules and re-voices "Hello" only; "Hi" has no rule and keeps its take.
  writeFileSync(path.join(project, 'brand.json'), JSON.stringify({voice: {...paid, pronunciations: [{string_to_replace: 'Hello', alias: 'Hel-oh'}]}}))
  rmSync(calls)
  const changed = run([], env, withDictionary)
  assert.equal(changed.status, 0, changed.stderr)
  const [set, again] = sent()
  assert.match(set.url, /dict-1\/set-rules$/)
  assert.equal(sent().length, 2)
  assert.equal(again.body.text, 'Hello')
  assert.deepEqual(again.body.pronunciation_dictionary_locators, [{pronunciation_dictionary_id: 'dict-1', version_id: 'v2'}])
  assert.equal(JSON.parse(readFileSync(path.join(project, 'pronunciation.json'))).versionId, 'v2')
})

test('malformed pronunciations fail before any request', (t) => {
  const {run} = film(t, {...paid, pronunciations: [{word: 'Hello'}]})
  const result = run([], {ELEVENLABS_API_KEY: 'test'})
  assert.equal(result.status, 1)
  assert.match(result.stderr, /string_to_replace/)
})

test('the SDK retries a rate-limited speech request', (t) => {
  const {project, out, run} = film(t)
  const result = run(['intro'], {ELEVENLABS_API_KEY: 'test', COUNT: path.join(project, 'count')}, `async (url, options) => {
    const {existsSync, writeFileSync} = await import('node:fs')
    if (!existsSync(process.env.COUNT)) {
      writeFileSync(process.env.COUNT, '1')
      return Response.json({detail: {status: 'too_many_concurrent_requests'}}, {status: 429, headers: {'retry-after': '1'}})
    }
    return (${speech})(url, options)
  }`)
  assert.equal(result.status, 0, result.stderr)
  assert.equal(readFileSync(path.join(out, 'vo.mp3'), 'utf8'), 'Hello')
})

test('a network failure is reported at once, not after the SDK\'s request timeout', (t) => {
  const {run} = film(t)
  const started = Date.now()
  const result = run(['intro'], {ELEVENLABS_API_KEY: 'test'}, `async () => { throw new TypeError('fetch failed') }`)
  assert.equal(result.status, 1)
  assert.match(result.stderr, /text-to-speech for voice demo failed: fetch failed\. Check your connection/)
  assert.ok(Date.now() - started < 30000, 'the CLI waited for a timer')
})

test('brand.json voice settings keep their API names on the wire, and a misspelt one fails', (t) => {
  const settings = {stability: 0.5, similarity_boost: 0.8, style: 0.2, use_speaker_boost: true}
  const {project, run} = film(t, {...paid, settings})
  const calls = path.join(project, 'calls.jsonl')
  const result = run(['intro'], {ELEVENLABS_API_KEY: 'test', CALLS: calls}, withDictionary)
  assert.equal(result.status, 0, result.stderr)
  assert.deepEqual(JSON.parse(readFileSync(calls, 'utf8')).body.voice_settings, settings)
  writeFileSync(path.join(project, 'brand.json'), JSON.stringify({voice: {...paid, settings: {stabilty: 0.5}}}))
  writeFileSync(path.join(project, 'beats/intro/vo.txt'), 'Changed')
  const typo = run(['intro'], {ELEVENLABS_API_KEY: 'test'})
  assert.equal(typo.status, 1)
  assert.match(typo.stderr, /voice\.settings.*stabilty/)
  assert.doesNotMatch(typo.stderr, /connection/)
})
