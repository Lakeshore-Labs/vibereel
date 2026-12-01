// `video-vibe voice` in a project: ElevenLabs (the SDK over a mocked fetch) and macOS say drafts, the take cache,
// --preflight and --restore, pronunciations and voice settings.
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, readdirSync, rmSync, existsSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { execFileSync, spawnSync } from 'node:child_process'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { wordsFromAlignment } from '@lakeshore-labs/video-vibe/node'
import * as serializers from '@elevenlabs/elevenlabs-js/serialization/index.js'

const cli = fileURLToPath(new URL('../scripts/cli.mjs', import.meta.url))
const paid = {id: 'demo', name: 'Demo', model: 'test'}
const fixture = name => readFileSync(new URL(`./fixtures/${name}.json`, import.meta.url), 'utf8')
// A raw API response as the SDK returns it (camelCase), for code that takes the SDK's objects.
const sdk = raw => serializers.AudioWithTimestampsResponse.parseOrThrow({audio_base64: '', ...raw}, {unrecognizedObjectKeys: 'strip'})

// A project with one video whose narration has two lines, intro and its variant intro.short.
function project(t, voice = paid) {
  const dir = mkdtempSync(path.join(tmpdir(), 'voice-test-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const configure = (v) => writeFileSync(path.join(dir, 'video-vibe.config.yaml'), JSON.stringify(v ? {voice: v} : {}))
  configure(voice)
  mkdirSync(path.join(dir, 'videos/tour'), { recursive: true })
  const narrate = (lines) => writeFileSync(path.join(dir, 'videos/tour/narration.yaml'), JSON.stringify(lines))
  narrate({intro: 'Hello', 'intro.short': 'Hi'})
  const mock = path.join(dir, 'speech.mjs')
  const run = (args = [], env = {}, handler = "() => { throw new Error('unexpected network call') }") => {
    writeFileSync(mock, `globalThis.fetch = ${handler}`)
    return spawnSync(process.execPath, ['--import', mock, cli, 'voice', ...args], {
      cwd: dir, encoding: 'utf8', env: {...process.env, ELEVENLABS_API_KEY: '', ...env},
    })
  }
  const tts = path.join(dir, '.video-vibe/tts')
  // The take files of a key: { json, mp3 } paths of each, newest name last.
  const takes = (key) => (existsSync(tts) ? readdirSync(tts, {recursive: true}) : []).filter(f => new RegExp(`(^|/)${key.replace('.', '\\.')}-[0-9a-f]{8}\\.json$`).test(f))
    .map(f => ({json: path.join(tts, f), mp3: path.join(tts, f.replace(/\.json$/, '.mp3'))}))
  const take = (key) => { const [only, ...more] = takes(key); assert.equal(more.length, 0, `one take of ${key}`); assert.ok(only, `a take of ${key}`); return only }
  return {dir, tts, run, configure, narrate, takes, take}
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

test('voice makes a take for a line and its variant, then reuses both offline', (t) => {
  const {run, take} = project(t)
  const first = run([], {ELEVENLABS_API_KEY: 'test'}, speech)
  assert.equal(first.status, 0, first.stderr)
  assert.equal(readFileSync(take('intro').mp3, 'utf8'), 'Hello')
  assert.equal(readFileSync(take('intro.short').mp3, 'utf8'), 'Hi')
  const cached = run()
  assert.equal(cached.status, 0, cached.stderr)
  assert.match(cached.stdout, /intro: unchanged\nintro\.short: unchanged/)
})

test('draft measures each sentence, including an unpunctuated tail, and is reused offline', (t) => {
  const {dir, run, configure, narrate, take, takes} = project(t, null)
  const line = 'A word. Three more words'
  narrate({intro: line})
  // Substitute a one-second tone for each utterance so the timing assertion is portable.
  writeFileSync(path.join(dir, 'say'), `#!/bin/sh
while [ "$1" != "-o" ]; do shift; done
exec ffmpeg -v error -f lavfi -i sine=frequency=440:sample_rate=22050 -t 1 "$2"
`, {mode: 0o755})
  const env = {PATH: dir + path.delimiter + process.env.PATH}
  const voiced = run(['--draft'], env)
  assert.equal(voiced.status, 0, voiced.stderr)
  assert.match(voiced.stdout, /0 credits/)
  const draft = take('intro')
  const made = JSON.parse(readFileSync(draft.json))
  const {words} = made
  assert.deepEqual(words.map(w => w.text), ['A', 'word.', 'Three', 'more', 'words'])
  assert.ok(words.every(w => w.type === 'word' && w.end > w.start))
  assert.ok(words[0].end < words[1].end - words[1].start)
  assert.equal(words[1].end, 1)
  assert.ok(words[2].start >= 1)
  assert.ok(Math.abs(words.at(-1).end - words[2].start - 1) < 1e-6)
  assert.equal(made.text, line)
  assert.match(made.voice, /say/i)
  assert.equal(made.seconds, words.at(-1).end)
  const probe = JSON.parse(execFileSync('ffprobe', ['-v','error','-show_entries','stream=codec_name:format=duration','-of','json',draft.mp3]))
  assert.equal(probe.streams[0].codec_name, 'mp3')
  assert.ok(Math.abs(Number(probe.format.duration) - made.seconds) < 0.1)
  const cached = run(['--draft'], {PATH: ''})
  assert.equal(cached.status, 0, cached.stderr)
  assert.match(cached.stdout, /unchanged/)
  // A new rate is a new take, which needs say.
  const changed = run(['--draft'], {PATH: '', SAY_RATE: '200'})
  assert.equal(changed.status, 1)
  assert.match(changed.stderr, /macOS.*say|say.*macOS/)
  // A paid take of the line is made beside the draft.
  configure(paid)
  const live = run([], {ELEVENLABS_API_KEY: 'test'}, speech)
  assert.equal(live.status, 0, live.stderr)
  assert.equal(takes('intro').length, 2)
  // ...and a draft pass keeps it: no say needed.
  assert.match(run(['--draft'], {PATH: ''}).stdout, /intro: unchanged/)
})

test('paid voice errors explain how to fix a library voice without leaking a stack', (t) => {
  const {run, takes} = project(t)
  const denied = run([], {ELEVENLABS_API_KEY: 'test'}, `() => Response.json(
    {detail:{status:'payment_required', message:'Library voices need a paid account'}}, {status:402})`)
  assert.equal(denied.status, 1)
  assert.match(denied.stderr, /demo/)
  assert.match(denied.stderr, /402/)
  assert.match(denied.stderr, /video-vibe\.config\.yaml/)
  assert.match(denied.stderr, /--draft/)
  assert.doesNotMatch(denied.stderr, /\n\s+at /)
  assert.deepEqual(takes('intro'), [])
})

test('preflight checks voice visibility and plan entitlement without creating a take', (t) => {
  const {run, tts} = project(t)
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
  const fail = check('free')
  assert.equal(fail.status, 1)
  assert.match(fail.stderr, /free/)
  assert.match(fail.stderr, /demo/)
  assert.match(fail.stderr, /video-vibe\.config\.yaml/)
  assert.equal(existsSync(tts), false)
})

test('preflight catches a visible community voice on a free account', (t) => {
  const {run} = project(t)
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

test('a failed speech request leaves every take as it was', (t) => {
  const {tts, run, narrate} = project(t)
  const env = {ELEVENLABS_API_KEY: 'test'}
  assert.equal(run([], env, speech).status, 0)
  const snapshot = () => readdirSync(tts, {recursive: true}).sort().map(f => statSync(path.join(tts, f)).isFile() ? [f, readFileSync(path.join(tts, f), 'utf8')] : [f])
  const previous = snapshot()
  narrate({intro: 'Updated narration', 'intro.short': 'Hi'})
  const retry = run([], env, `() => Response.json({detail:{status:'missing_permissions'}}, {status:403})`)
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
  const {run, take} = project(t)
  assert.equal(run([], {ELEVENLABS_API_KEY: 'test'}, speech).status, 0)
  const {json, mp3} = take('intro')
  const made = JSON.parse(readFileSync(json))
  assert.equal(made.history, 'hist-5')
  assert.equal(made.seconds, 0.5)
  assert.deepEqual(made.words, [{text: 'Hello', start: 0, end: 0.5, type: 'word'}])
  rmSync(mp3)
  const restored = run(['--restore', 'intro'], {ELEVENLABS_API_KEY: 'test'}, `(url, options) => {
    if (!url.endsWith('/v1/history/hist-5/audio') || (options?.method ?? 'GET') !== 'GET') throw new Error('unexpected ' + url)
    return new Response('Hello again')
  }`)
  assert.equal(restored.status, 0, restored.stderr)
  assert.match(restored.stdout, /0 credits/)
  assert.equal(readFileSync(mp3, 'utf8'), 'Hello again')
  assert.deepEqual(JSON.parse(readFileSync(json)), made)
  const missing = run(['--restore', 'outro'], {ELEVENLABS_API_KEY: 'test'})
  assert.equal(missing.status, 1)
  assert.match(missing.stderr, /no paid take/)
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
  const {dir, tts, run, configure} = project(t, {...paid, pronunciations: [{string_to_replace: 'Hello', alias: 'Heh-low'}]})
  const calls = path.join(dir, 'calls.jsonl')
  const sent = () => readFileSync(calls, 'utf8').trim().split('\n').map(line => JSON.parse(line))
  const env = {ELEVENLABS_API_KEY: 'test', CALLS: calls}
  const first = run([], env, withDictionary)
  assert.equal(first.status, 0, first.stderr)
  const [create, ...speak] = sent()
  assert.match(create.url, /add-from-rules$/)
  assert.deepEqual(create.body.rules, [{type: 'alias', string_to_replace: 'Hello', alias: 'Heh-low'}])
  assert.equal(speak.length, 2)
  for (const s of speak) assert.deepEqual(s.body.pronunciation_dictionary_locators, [{pronunciation_dictionary_id: 'dict-1', version_id: 'v1'}])
  const cache = JSON.parse(readFileSync(path.join(tts, 'pronunciation.json')))
  assert.deepEqual(cache, {id: 'dict-1', versionId: 'v1', rules: [{string_to_replace: 'Hello', alias: 'Heh-low'}]})

  // Same rules: nothing to do, offline.
  assert.equal(run([], {ELEVENLABS_API_KEY: 'test'}).status, 0)

  // A changed alias replaces the dictionary's rules and re-voices "Hello" only; "Hi" has no rule and keeps its take.
  configure({...paid, pronunciations: [{string_to_replace: 'Hello', alias: 'Hel-oh'}]})
  rmSync(calls)
  const changed = run([], env, withDictionary)
  assert.equal(changed.status, 0, changed.stderr)
  const [set, again] = sent()
  assert.match(set.url, /dict-1\/set-rules$/)
  assert.equal(sent().length, 2)
  assert.equal(again.body.text, 'Hello')
  assert.deepEqual(again.body.pronunciation_dictionary_locators, [{pronunciation_dictionary_id: 'dict-1', version_id: 'v2'}])
  assert.equal(JSON.parse(readFileSync(path.join(tts, 'pronunciation.json'))).versionId, 'v2')
})

test('malformed pronunciations fail before any request', (t) => {
  const {run} = project(t, {...paid, pronunciations: [{word: 'Hello'}]})
  const result = run([], {ELEVENLABS_API_KEY: 'test'})
  assert.equal(result.status, 1)
  assert.match(result.stderr, /string_to_replace/)
})

test('the SDK retries a rate-limited speech request', (t) => {
  const {dir, run, narrate, take} = project(t)
  narrate({intro: 'Hello'})
  const result = run([], {ELEVENLABS_API_KEY: 'test', COUNT: path.join(dir, 'count')}, `async (url, options) => {
    const {existsSync, writeFileSync} = await import('node:fs')
    if (!existsSync(process.env.COUNT)) {
      writeFileSync(process.env.COUNT, '1')
      return Response.json({detail: {status: 'too_many_concurrent_requests'}}, {status: 429, headers: {'retry-after': '1'}})
    }
    return (${speech})(url, options)
  }`)
  assert.equal(result.status, 0, result.stderr)
  assert.equal(readFileSync(take('intro').mp3, 'utf8'), 'Hello')
})

test('a network failure is reported at once, not after the SDK\'s request timeout', (t) => {
  const {run} = project(t)
  const started = Date.now()
  const result = run([], {ELEVENLABS_API_KEY: 'test'}, `async () => { throw new TypeError('fetch failed') }`)
  assert.equal(result.status, 1)
  assert.match(result.stderr, /text-to-speech for voice demo failed: fetch failed\. Check your connection/)
  assert.ok(Date.now() - started < 30000, 'the CLI waited for a timer')
})

test('voice settings keep their API names on the wire, and a misspelt one fails', (t) => {
  const settings = {stability: 0.5, similarity_boost: 0.8, style: 0.2, use_speaker_boost: true}
  const {dir, run, configure, narrate} = project(t, {...paid, settings})
  narrate({intro: 'Hello'})
  const calls = path.join(dir, 'calls.jsonl')
  const result = run([], {ELEVENLABS_API_KEY: 'test', CALLS: calls}, withDictionary)
  assert.equal(result.status, 0, result.stderr)
  assert.deepEqual(JSON.parse(readFileSync(calls, 'utf8')).body.voice_settings, settings)
  configure({...paid, settings: {stabilty: 0.5}})
  const typo = run([], {ELEVENLABS_API_KEY: 'test'})
  assert.equal(typo.status, 1)
  assert.match(typo.stderr, /voice\.settings.*stabilty/)
})
