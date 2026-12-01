// A project (video-vibe init): its skeleton, the config's $VAR, voice takes cached as .video-vibe/tts/<key>-<hash8>,
// captions beside them, and a video's metadata reading captures and takes from .video-vibe/.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { takeSchema } from '@lakeshore-labs/video-vibe'
import { beat, createFilm } from '@lakeshore-labs/video-vibe/film'

const cli = fileURLToPath(new URL('../scripts/cli.mjs', import.meta.url))

function project(t) {
  const dir = mkdtempSync(path.join(tmpdir(), 'video-vibe-project-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const run = (args, { env = {}, fetch = "() => { throw new Error('unexpected network call') }" } = {}) => {
    writeFileSync(path.join(dir, 'fetch.mjs'), `globalThis.fetch = ${fetch}`)
    // An undefined variable is left out, so .env can set it.
    const merged = Object.fromEntries(Object.entries({ ...process.env, ELEVENLABS_API_KEY: '', ...env }).filter(([, v]) => v !== undefined))
    return spawnSync(process.execPath, ['--import', path.join(dir, 'fetch.mjs'), cli, ...args], { cwd: dir, encoding: 'utf8', env: merged })
  }
  return { dir, run }
}

test('init writes the project skeleton and never overwrites a file', (t) => {
  const { dir, run } = project(t)
  const made = run(['init', 'Atlas Films'])
  assert.equal(made.status, 0, made.stderr)
  const root = path.join(dir, 'Atlas Films')
  for (const file of ['video-vibe.config.yaml', 'remotion.ts', 'remotion.config.ts', 'components.json', '.gitignore', '.env.example', 'recordings/example.yaml',
    'recordings/include/settle.yaml', 'videos/example/video.tsx', 'videos/example/narration.yaml', 'assets', 'components']) assert.ok(existsSync(path.join(root, file)), file)
  assert.equal(JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8')).name, 'atlas-films')
  assert.deepEqual(readFileSync(path.join(root, '.gitignore'), 'utf8').trim().split('\n'), ['node_modules/', '.video-vibe/', '.auth/', 'out/', '.env', '.env.*', '!.env.example'])
  assert.match(readFileSync(path.join(root, 'video-vibe.config.yaml'), 'utf8'), /^# yaml-language-server: \$schema=\.\/node_modules\/@lakeshore-labs\/video-vibe\/dist\/config\.schema\.json/)
  writeFileSync(path.join(root, 'remotion.ts'), 'mine')
  const again = run(['init', 'Atlas Films'])
  assert.notEqual(again.status, 0)
  assert.match(again.stderr, /already has .*remotion\.ts/)
  assert.equal(readFileSync(path.join(root, 'remotion.ts'), 'utf8'), 'mine')
})

// The with-timestamps response: the "audio" is the text sent, each character 0.1 s.
const speech = `async (url, options) => {
  if (!url.includes('/with-timestamps')) throw new Error('unexpected endpoint ' + url)
  const { text } = JSON.parse(options.body)
  const characters = [...text]
  return Response.json({
    audio_base64: Buffer.from(text).toString('base64'),
    alignment: { characters, character_start_times_seconds: characters.map((_, i) => i / 10), character_end_times_seconds: characters.map((_, i) => (i + 1) / 10) },
  }, { headers: { 'history-item-id': 'hist-1' } })
}`
const hash8 = (signature) => createHash('sha256').update(JSON.stringify(signature)).digest('hex').slice(0, 8)

test('voice takes are named <key>-<hash8> of what makes the audio, made once, and captioned beside', (t) => {
  const { dir, run } = project(t)
  writeFileSync(path.join(dir, 'video-vibe.config.yaml'), 'voice: { id: $VOICE, model: m1 }\n')
  mkdirSync(path.join(dir, 'videos/tour'), { recursive: true })
  writeFileSync(path.join(dir, 'videos/tour/narration.yaml'), 'intro: Hello Atlas.\n')
  const unset = run(['voice'])
  assert.notEqual(unset.status, 0)
  assert.match(unset.stderr, /uses \$VOICE, which is not set/)
  // .env is read: VOICE comes from it.
  writeFileSync(path.join(dir, '.env'), 'VOICE=v1\nELEVENLABS_API_KEY=test\n')
  const first = run(['voice'], { fetch: speech, env: { ELEVENLABS_API_KEY: undefined } })
  assert.equal(first.status, 0, first.stderr)
  const name = `intro-${hash8({ text: 'Hello Atlas.', provider: 'elevenlabs', voice: 'v1', model: 'm1' })}`
  const tts = path.join(dir, '.video-vibe/tts')
  assert.deepEqual(readdirSync(tts).sort(), [`${name}.json`, `${name}.mp3`])
  assert.equal(readFileSync(path.join(tts, `${name}.mp3`), 'utf8'), 'Hello Atlas.')
  const take = takeSchema.parse(JSON.parse(readFileSync(path.join(tts, `${name}.json`), 'utf8')))
  assert.deepEqual([take.text, take.provider, take.voice, take.model, take.history], ['Hello Atlas.', 'elevenlabs', 'v1', 'm1', 'hist-1'])
  assert.deepEqual(take.words.map((w) => w.text), ['Hello', 'Atlas.'])
  // Unchanged: no request (the fetch mock throws on any).
  const cached = run(['voice'], { env: { ELEVENLABS_API_KEY: undefined } })
  assert.equal(cached.status, 0, cached.stderr)
  assert.match(cached.stdout, /intro: unchanged/)
  // A draft is not made for a line a paid take says.
  assert.match(run(['voice', '--draft']).stdout, /intro: unchanged/)
  // A pronunciation the line contains changes what it sounds like, so it is a new take.
  writeFileSync(path.join(dir, 'video-vibe.config.yaml'), 'voice: { id: $VOICE, model: m1, pronunciations: [{ string_to_replace: Atlas, alias: At-las }] }\n')
  const dictionary = `async (url, options) => url.includes('pronunciation-dictionaries') ? Response.json({ id: 'd1', version_id: 'v1', version_rules_num: 1, name: 'x', created_by: 'x', creation_time_unix: 0 }) : (${speech})(url, options)`
  const changed = run(['voice'], { fetch: dictionary, env: { ELEVENLABS_API_KEY: undefined } })
  assert.equal(changed.status, 0, changed.stderr)
  const named = `intro-${hash8({ text: 'Hello At-las.', provider: 'elevenlabs', voice: 'v1', model: 'm1' })}`
  assert.ok(existsSync(path.join(tts, `${named}.mp3`)))
  // Captions: a .vtt beside each take.
  const captions = run(['captions', 'intro'])
  assert.equal(captions.status, 0, captions.stderr)
  assert.match(readFileSync(path.join(tts, `${name}.vtt`), 'utf8'), /^WEBVTT\n\n1\n00:00:00\.000 --> 00:00:01\.200\nHello Atlas\./)
})

test('a video reads its recording from captures/ and the newest paid take saying its line from tts/', async () => {
  const b = beat('intro', 'Intro', 'Hello Atlas.', () => [], ['app'])
  const film = createFilm({ beats: { intro: b }, versions: { tour: ['intro'] }, fps: 30, overlap: 0, musicTail: 1, length: (_, words) => (words ? 99 : 1) })
  const words = (text) => [{ text, start: 0, end: 1, type: 'word' }]
  const take = (text, provider, made) => ({ text, words: words(made), seconds: 1, provider, voice: 'v', made })
  const files = new Map([
    ['captures/app/events.json', { duration: 2, size: { width: 1920, height: 1080 }, events: [] }],
    ['captures/app/raw.mp4', ''],
    ['tts/intro-00000001.json', take('Hello Atlas.', 'elevenlabs', '2026-01-01T00:00:00.000Z')],
    ['tts/intro-00000001.mp3', ''],
    ['tts/intro-00000002.json', take('Hello Atlas.', 'elevenlabs', '2026-02-01T00:00:00.000Z')],
    ['tts/intro-00000002.mp3', ''],
    ['tts/intro-00000003.json', take('Hello Atlas.', 'say', '2026-03-01T00:00:00.000Z')],
    ['tts/intro-00000003.mp3', ''],
    ['tts/intro-00000004.json', take('An older line.', 'elevenlabs', '2026-04-01T00:00:00.000Z')],
    ['tts/intro-00000004.mp3', ''],
  ])
  const { props } = await film.metadata({ version: 'tour', recs: {}, voices: [], music: [] }, (f) => files.has(f), async (f) => files.get(f), () => [...files.keys()])
  assert.equal(props.recs.app.duration, 2)
  assert.deepEqual(props.audio, ['tts/intro-00000002.mp3'])
  assert.deepEqual(props.voices, [words('2026-02-01T00:00:00.000Z')])
  files.set('captures/app/failed.json', { message: 'Recording "app" failed while capturing. Rerun video-vibe record recordings/app.yaml.' })
  await assert.rejects(film.metadata({ version: 'tour', recs: {}, voices: [], music: [] }, (f) => files.has(f), async (f) => files.get(f), () => [...files.keys()]), /recordings\/app\.yaml/)
})
