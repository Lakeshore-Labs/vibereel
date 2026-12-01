// Narration: each line voiced once with ElevenLabs (official SDK; speech and character timings in one call), or as an
// offline draft with macOS say. Writes public/<id>/vo.mp3, transcript.json (word timings) and vo.json (what it says,
// how it was made), staged and published metadata-last. A line whose take is current is skipped. The lines come from
// an older film's beats/<id>/vo[.<variant>].txt.
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { parseArgs } from 'node:util'
import { ElevenLabsClient, ElevenLabsError, ElevenLabsTimeoutError } from '@elevenlabs/elevenlabs-js'
import { VoiceSettings } from '@elevenlabs/elevenlabs-js/serialization/index.js'
import { z } from 'zod'
import { parse } from 'yaml'
import { generatedDir, takeFilePattern, takeSchema, transcriptSchema, ttsFiles, voiceMetaSchema, type Take, type TranscriptWord as Word } from '../artifacts'
import { narrationSchema, voiceSchema, type Voice } from '../config'
import { voiceFiles } from '../voice-files.mjs'
import { messageOf, parseFile, readConfig } from './load'

type Rule = NonNullable<Voice['pronunciations']>[number]

const chooseVoice = 'Set voice.id in video-vibe.config.yaml (brand.json in an older film) to a voice available to this account, or use --draft.'
const planFix = 'Use a plan that includes this voice. ' + chooseVoice

// ---- word timings ------------------------------------------------------------------------------------------------
// Word timings from ElevenLabs' character alignment (the SDK's textToSpeech.convertWithTimestamps response).
// `alignment` is keyed to the characters of the text as sent, so "99" stays "99" even though the voice says
// "ninety-nine"; `normalizedAlignment` (the spoken form) is only a fallback. A run of non-space characters is a
// word; a run with no letter or digit (a dash) joins the word before it.
const alignmentSchema = z.object({ characters: z.array(z.string()), characterStartTimesSeconds: z.array(z.number()), characterEndTimesSeconds: z.array(z.number()) })
const withTimestamps = z.object({ alignment: alignmentSchema.nullish(), normalizedAlignment: alignmentSchema.nullish() }).loose()

export function wordsFromAlignment(response: unknown): Word[] {
  const parsed = withTimestamps.safeParse(response)
  const a = parsed.success ? parsed.data.alignment ?? parsed.data.normalizedAlignment : undefined
  if (!a?.characters.length) throw new Error('ElevenLabs returned no character alignment.')
  const words: Word[] = []
  let word: Word | null = null
  a.characters.forEach((c, i) => {
    if (/^\s*$/.test(c)) {
      word = null
      return
    }
    if (!word) {
      word = { text: '', start: a.characterStartTimesSeconds[i] ?? 0, end: a.characterEndTimesSeconds[i] ?? 0, type: 'word' }
      words.push(word)
    }
    word.text += c
    word.end = a.characterEndTimesSeconds[i] ?? word.end
  })
  return words.reduce<Word[]>((out, w) => {
    const prev = out[out.length - 1]
    if (prev && !/[\p{L}\p{N}]/u.test(w.text)) {
      prev.text += ' ' + w.text
      prev.end = w.end
    } else out.push(w)
    return out
  }, [])
}

// ---- draft voice: macOS say ----------------------------------------------------------------------------------------
// Measure each sentence with the local speech engine. Word boundaries within a sentence are estimates.
function draftVoice(text: string, voice: string, rate: string) {
  const dir = mkdtempSync(path.join(tmpdir(), 'video-vibe-say-'))
  const run = (command: string, args: string[], input?: string) => {
    try {
      return execFileSync(command, args, { cwd: dir, ...(input === undefined ? {} : { input }), encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] })
    } catch (error) {
      const e = z.object({ code: z.string().optional(), stderr: z.string().optional(), message: z.string().optional() }).loose().safeParse(error)
      if (e.success && e.data.code === 'ENOENT') throw new Error(`Draft voice needs macOS say and FFmpeg (ffmpeg and ffprobe) on PATH. Missing ${command}.`, { cause: error })
      const fix = command === 'say' ? " Choose an installed SAY_VOICE from say -v '?' and a positive SAY_RATE." : ''
      throw new Error(`${command} failed: ${(e.success && (e.data.stderr?.trim() || e.data.message)) || String(error)}.${fix}`, { cause: error })
    }
  }
  try {
    const words: Word[] = []
    const clips: string[] = []
    let elapsed = 0
    for (const { segment } of new Intl.Segmenter(undefined, { granularity: 'sentence' }).segment(text)) {
      const sentence = segment.trim()
      if (!sentence) continue
      const file = `${clips.length}.aiff`
      run('say', ['-v', voice, '-r', rate, '-o', file, '-f', '-'], sentence)
      const duration = Number(run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file]))
      if (!(duration > 0 && Number.isFinite(duration))) throw new Error(`No speech produced by macOS voice ${voice}. Check SAY_VOICE and SAY_RATE.`)
      const tokens = sentence.split(/\s+/u)
      const total = tokens.reduce((n, word) => n + word.length, 0)
      let length = 0
      for (const word of tokens) {
        const start = elapsed + duration * (length / total)
        length += word.length
        words.push({ text: word, start, end: elapsed + duration * (length / total), type: 'word' })
      }
      elapsed += duration
      clips.push(`file '${file}'`)
    }
    writeFileSync(path.join(dir, 'list.txt'), clips.join('\n'))
    run('ffmpeg', ['-v', 'error', '-f', 'concat', '-i', 'list.txt', '-ar', '44100', '-ac', '1', '-b:a', '128k', 'vo.mp3'])
    return { audio: readFileSync(path.join(dir, 'vo.mp3')), transcript: { text, words }, history: undefined }
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

// ---- ElevenLabs ----------------------------------------------------------------------------------------------------
// The official SDK: typed errors, and retries with backoff for 408, 429 and 5xx.
let client: ElevenLabsClient | undefined
function elevenlabs(voice: Voice) {
  const apiKey = process.env.ELEVENLABS_API_KEY
  if (!apiKey) throw new Error(`Set ELEVENLABS_API_KEY to use ElevenLabs voice ${voice.id}, or use --draft.`)
  return client ??= new ElevenLabsClient({ apiKey, maxRetries: 3 })
}

const errorDetail = z.object({ detail: z.object({ status: z.string().optional(), code: z.string().optional() }).loose().optional() }).loose()

// One SDK call, with a failure explained as what to change.
async function request<T>(voice: Voice, action: string, call: (sdk: ElevenLabsClient) => Promise<T>): Promise<T> {
  const label = `ElevenLabs ${action} for voice ${voice.id}`
  const sdk = elevenlabs(voice)
  try {
    return await call(sdk)
  } catch (error) {
    if (!(error instanceof ElevenLabsError) || error instanceof ElevenLabsTimeoutError || error.statusCode === undefined) {
      throw new Error(`${label} failed: ${messageOf(error)}. Check your connection and retry.`, { cause: error })
    }
    const status = error.statusCode
    const body = errorDetail.safeParse(error.body)
    const detail = body.success ? body.data.detail : undefined
    const code = detail?.status ?? detail?.code ?? ''
    let fix
    if (/quota|character_limit|credit/.test(code)) fix = 'Check the credit balance and limits for this key, or use --draft.'
    else if (status === 402 || /paid|payment|subscription/.test(code)) fix = planFix
    // A dictionary belongs to one workspace: a key from another sees a committed pronunciation.json's id as missing.
    else if (status === 404 && action.includes('pronunciation')) fix = 'pronunciation.json names a dictionary this key’s workspace cannot see. Delete it to create one for this workspace.'
    else if (status === 404 || code === 'voice_not_found') fix = chooseVoice
    else if (status === 403 || code === 'missing_permissions') fix = `Check this key’s ${action} permission and workspace access.`
    else if (status === 401) fix = 'Check ELEVENLABS_API_KEY and the workspace that issued it.'
    else if (status === 429 || status >= 500) fix = 'Retry later.'
    else fix = 'Check the narration, pronunciations and voice model settings.'
    throw new Error(`${label} failed (HTTP ${status}${code ? ', ' + code : ''}). ${fix}`, { cause: error })
  }
}

async function preflightVoice(voice: Voice) {
  const info = await request(voice, 'voices read', (c) => c.voices.get(voice.id))
  const { tier } = await request(voice, 'user read', (c) => c.user.subscription.get())
  if (info.voiceId !== voice.id || !tier) throw new Error(`Could not verify ElevenLabs voice ${voice.id} and subscription. ${chooseVoice}`)
  if (info.availableForTiers?.length && !info.availableForTiers.includes(tier)) {
    throw new Error(`ElevenLabs voice ${voice.id} is unavailable on the ${tier} plan. ${planFix}`)
  }
  if (tier === 'free') {
    // Community voices can be visible in My Voices but cannot be used through the API on Free.
    const { voices } = await request(voice, 'voices read', (c) => c.voices.search({ voiceIds: voice.id, voiceType: 'community', includeTotalCount: false }))
    if (voices.some((v) => v.voiceId === voice.id)) throw new Error(`ElevenLabs library voice ${voice.id} requires a paid API plan. ${planFix}`)
  }
  console.log(`Voice ${voice.id} is visible to this key and available on the ${tier} plan. Speech permission is checked during generation. 0 credits.`)
}

const dictionaryFile = z.object({ id: z.string(), versionId: z.string(), rules: z.array(z.object({ string_to_replace: z.string(), alias: z.string() })) }).partial()

// voice.pronunciations, [{string_to_replace, alias}], as an ElevenLabs pronunciation dictionary. Its id and version are
// cached in `file` (an older film's pronunciation.json, a project's .video-vibe/tts/pronunciation.json) with the rules
// they hold; changed rules replace the dictionary's rules (a new version) instead of creating another dictionary.
async function pronunciationLocators(file: string, name: string, voice: Voice, rules: Rule[]) {
  if (!rules.length) return []
  let dictionary = existsSync(file) ? dictionaryFile.parse(JSON.parse(readFileSync(file, 'utf8'))) : {}
  if (JSON.stringify(dictionary.rules) !== JSON.stringify(rules)) {
    const sdkRules = rules.map((r) => ({ type: 'alias' as const, stringToReplace: r.string_to_replace, alias: r.alias }))
    const existing = dictionary.id
    const { id, versionId } = await request(voice, 'pronunciation dictionary write', (c) => existing
      ? c.pronunciationDictionaries.rules.set(existing, { rules: sdkRules })
      : c.pronunciationDictionaries.createFromRules({ name: `video-vibe ${name}`, rules: sdkRules }))
    dictionary = { id, versionId, rules }
    writeFileSync(file, JSON.stringify(dictionary, null, 2) + '\n')
  }
  const { id, versionId } = dictionary
  if (!id || !versionId) throw new Error(`${file} names no dictionary; delete it and run voice again.`)
  return [{ pronunciationDictionaryId: id, versionId }]
}

// The voice config keeps the API's names (similarity_boost); the SDK's request takes its own (similarityBoost) and
// would drop the others silently. Its serializer converts them and rejects a misspelt key.
function voiceSettings(voice: Voice) {
  if (!voice.settings) return undefined
  try {
    return VoiceSettings.parseOrThrow(voice.settings)
  } catch (error) {
    throw new Error(`voice.settings: ${messageOf(error)}. Use the API's names, such as similarity_boost.`, { cause: error })
  }
}

// One paid call: speech and its character timings together. The history item re-downloads the audio for free.
async function paidVoice(text: string, voice: Voice, settings: ReturnType<typeof voiceSettings>, locators: { pronunciationDictionaryId: string; versionId: string }[]) {
  const action = locators.length ? 'text-to-speech with pronunciation dictionary' : 'text-to-speech'
  const { data, rawResponse } = await request(voice, action, (c) => c.textToSpeech.convertWithTimestamps(voice.id, {
    text, outputFormat: 'mp3_44100_128',
    ...(voice.model ? { modelId: voice.model } : {}), ...(settings ? { voiceSettings: settings } : {}),
    ...(locators.length ? { pronunciationDictionaryLocators: locators } : {}),
  }).withRawResponse())
  const history = rawResponse.headers.get('history-item-id') || undefined
  return { audio: Buffer.from(data.audioBase64, 'base64'), transcript: { text, words: wordsFromAlignment(data) }, history }
}

type Line = { name: string; id: string; variant?: string | undefined; text: string; source: string }

// A take's audio from its ElevenLabs history item (0 credits).
async function historyAudio(voice: Voice, name: string, history: string) {
  const stream = await request(voice, 'history read', (c) => c.history.getAudio(history))
  const audio = Buffer.from(await new Response(stream).arrayBuffer())
  if (!audio.length) throw new Error(`${name}: ElevenLabs history item ${history} returned no audio.`)
  return audio
}

// The voice command's options; at most one of --draft, --preflight and --restore.
function voiceArgs(argv: string[], usage: string) {
  const { values, positionals } = parseArgs({
    args: argv, options: { draft: { type: 'boolean' }, preflight: { type: 'boolean' }, restore: { type: 'string', multiple: true } }, allowPositionals: true,
  })
  const { draft = false, preflight = false, restore = [] } = values
  if ([draft, preflight, restore.length].filter(Boolean).length > 1) throw new Error(usage)
  return { draft, preflight, restore, positionals }
}

// Download a take's audio again from its ElevenLabs history item (0 credits); its timings are already on disk.
async function restoreVoice(publicDir: string, voice: Voice, names: string[]) {
  for (const name of names) {
    const [id = '', variant] = name.split(':')
    const files = voiceFiles(id, variant)
    const meta = path.join(publicDir, files.metadata)
    const made = existsSync(meta) ? voiceMetaSchema.parse(JSON.parse(readFileSync(meta, 'utf8'))) : undefined
    const history = made?.history
    if (!history) throw new Error(`${name}: public/${files.metadata} names no ElevenLabs history item. Run voice ${name} to generate it.`)
    if (!existsSync(path.join(publicDir, files.transcript))) throw new Error(`${name}: public/${files.transcript} is missing. Run voice ${name} to generate it.`)
    const audio = await historyAudio(voice, name, history)
    const audioPath = path.join(publicDir, files.audio)
    writeFileSync(audioPath + '.pending', audio)
    renameSync(audioPath + '.pending', audioPath)
    console.log(`${name}: restored from history item ${history}`)
  }
  console.log('0 credits (history download)')
}

const brandFile = z.object({ voice: voiceSchema.loose().optional() }).loose()

// The macOS say voice and rate of a draft, from SAY_VOICE and SAY_RATE.
function sayVoice() {
  const say = process.env.SAY_VOICE || 'Samantha'
  const rate = process.env.SAY_RATE || '175'
  if (!/^[1-9]\d*$/.test(rate)) throw new Error('Set SAY_RATE to a positive number of words per minute.')
  return { say, rate }
}

// Writes `files` (name → content) into `dir` all or nothing: staged in a .pending directory (which also keeps two
// writers of one take apart), renamed in order, the last one last.
function publish(dir: string, name: string, files: [string, string | Buffer][]) {
  mkdirSync(dir, { recursive: true })
  const stage = path.join(dir, `${name}.pending`)
  try {
    mkdirSync(stage)
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 'EEXIST') throw new Error(`${name}: a voice take is already in progress. If the previous process stopped, remove ${stage} and retry.`, { cause: error })
    throw error
  }
  try {
    for (const [file, data] of files) writeFileSync(path.join(stage, file), data)
    for (const [file] of files) renameSync(path.join(stage, file), path.join(dir, file))
  } finally {
    rmSync(stage, { recursive: true, force: true })
  }
}

// The words of a take, checked: audio, and words that end after the start.
function checked(audio: Buffer, words: Word[]) {
  const seconds = words.reduce((end, w) => Math.max(end, w.end), 0)
  if (!audio.length || !(seconds > 0 && Number.isFinite(seconds))) throw new Error('Missing audio or timed words. Check the narration and try again.')
  return seconds
}

// What a line sounds like to the voice: its pronunciation aliases applied, so a rule changes only the lines it touches.
const spoken = (text: string, rules: Rule[]) => rules.reduce((t, r) => t.replace(new RegExp(r.string_to_replace.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'giu'), r.alias), text)

// `video-vibe voice [video ...] [--draft | --preflight | --restore key]`, in a project: each line of
// videos/<slug>/narration.yaml, voiced into .video-vibe/tts/<key>-<hash8>.mp3 and .json. The hash is sha256 of the line
// after pronunciations and the provider, voice, model and settings (a draft's: say's voice and rate), so a take is made
// once and reused while they stay the same. A draft is not made for a line a paid take already says.
export async function voiceProject(argv: string[]) {
  const usage = 'Usage: voice [video ...] [--draft | --preflight | --restore key], in a project (where video-vibe.config.yaml is); in an older film: voice <film directory> [beat ...]'
  const { draft, preflight, restore, positionals: selected } = voiceArgs(argv, usage)
  if (!existsSync('video-vibe.config.yaml')) throw new Error(usage)
  const voice = draft ? undefined : readConfig().voice
  if (!draft && !voice) throw new Error('Configure voice.id in video-vibe.config.yaml, or use --draft.')
  const dir = path.resolve(generatedDir, 'tts')
  const takes = () => (existsSync(dir) ? readdirSync(dir) : []).flatMap((f) => {
    const key = takeFilePattern.exec(`tts/${f}`)?.groups?.key
    return key ? [{ key, file: path.join(dir, f), take: parseFile(takeSchema, path.join(dir, f)) }] : []
  })
  if (preflight && voice) return preflightVoice(voice)
  if (restore.length && voice) {
    for (const key of restore) {
      const paid = takes().filter((t) => t.key === key && t.take.history).sort((a, b) => b.take.made.localeCompare(a.take.made))
      const history = paid[0]?.take.history
      if (!paid[0] || !history) throw new Error(`${key}: no paid take in ${dir} names an ElevenLabs history item. Run voice to generate it.`)
      publish(dir, key, [[path.basename(paid[0].file).replace(/\.json$/u, '.mp3'), await historyAudio(voice, key, history)]])
      console.log(`${key}: restored from history item ${history}`)
    }
    console.log('0 credits (history download)')
    return
  }
  const videos = existsSync('videos') ? readdirSync('videos').filter((v) => existsSync(path.join('videos', v, 'narration.yaml'))) : []
  for (const v of selected) if (!videos.includes(v)) throw new Error(`No videos/${v}/narration.yaml`)
  const lines = videos.filter((v) => !selected.length || selected.includes(v))
    .flatMap((v) => Object.entries(parseFile(narrationSchema, path.join('videos', v, 'narration.yaml'), (f) => parse(readFileSync(f, 'utf8')))))
  const say = draft ? sayVoice() : undefined
  const rules: Rule[] = voice?.pronunciations ?? []
  const settings = voice && voiceSettings(voice)
  let locators: Awaited<ReturnType<typeof pronunciationLocators>> | undefined // created on the first line that needs a paid take
  let spent = 0
  for (const [key, text] of lines) {
    const signature = say ? { text, provider: 'say', voice: say.say, rate: say.rate } : { text: spoken(text, rules), provider: 'elevenlabs', voice: voice?.id, model: voice?.model, settings: voice?.settings }
    const files = ttsFiles(key, createHash('sha256').update(JSON.stringify(signature)).digest('hex').slice(0, 8))
    const done = (f: string) => existsSync(path.join(generatedDir, f))
    if ((done(files.audio) && done(files.take)) || (say && takes().some((t) => t.key === key && t.take.provider === 'elevenlabs' && t.take.text === text))) {
      console.log(`${key}: unchanged`)
      continue
    }
    try {
      const made = say ? draftVoice(text, say.say, say.rate) : voice && await paidVoice(text, voice, settings, locators ??= await pronunciationLocators(path.join(dir, 'pronunciation.json'), path.basename(process.cwd()), voice, rules))
      if (!made) continue
      const seconds = checked(made.audio, made.transcript.words)
      const take: Take = {
        text, words: made.transcript.words, seconds, provider: say ? 'say' : 'elevenlabs', voice: say ? `say ${say.say}` : voice?.name ?? voice?.id ?? '',
        ...(voice?.model && !say ? { model: voice.model } : {}), ...(made.history ? { history: made.history } : {}), made: new Date().toISOString(),
      }
      publish(dir, key, [[path.basename(files.audio), made.audio], [path.basename(files.take), JSON.stringify(takeSchema.parse(take), null, 2)]])
      if (!say) spent += text.length
      console.log(`${files.audio}: ${seconds.toFixed(1)}s, ${text.length} characters`)
    } catch (error) {
      throw new Error(`${key}: ${messageOf(error)}`, { cause: error })
    }
  }
  console.log(say ? '0 credits (offline draft)' : `~${spent} credits`)
}

// `video-vibe voice <film directory> [beat[:variant] ...] [--draft | --preflight | --restore beat[:variant]]`
export async function voiceCommand(argv: string[]) {
  const usage = 'Usage: voice <film directory> [beat[:variant] ...] [--draft | --preflight | --restore beat[:variant]]'
  const { draft, preflight, restore, positionals: [target, ...selected] } = voiceArgs(argv, usage)
  if (!target) throw new Error(usage)
  const root = path.resolve(target)
  const voice = draft ? undefined : brandFile.parse(JSON.parse(readFileSync(path.join(root, 'brand.json'), 'utf8'))).voice
  if (!draft && !voice?.id) throw new Error('Configure the ElevenLabs voice.id in brand.json, or use --draft.')
  const lines: Line[] = readdirSync(path.join(root, 'beats'), { withFileTypes: true }).filter((d) => d.isDirectory()).flatMap(({ name: id }) =>
    readdirSync(path.join(root, 'beats', id)).flatMap((file) => {
      const match = /^vo(?:\.([\w-]+))?\.txt$/.exec(file)
      if (!match) return []
      const variant = match[1]
      const text = readFileSync(path.join(root, 'beats', id, file), 'utf8').trim()
      return [{ id, variant, text, name: variant ? `${id}:${variant}` : id, source: `beats/${id}/${file}` }]
    }))
  const publicDir = path.join(root, 'public')
  if (preflight && voice) return preflightVoice(voice)
  if (restore.length && voice) return restoreVoice(publicDir, voice, [...restore, ...selected])
  const { say, rate } = draft || !voice ? sayVoice() : { say: '', rate: '' }
  for (const name of selected) if (!lines.some((e) => e.name === name)) throw new Error(`Unknown narration: ${name}`)
  const rules: Rule[] = draft || !voice ? [] : (voice.pronunciations ?? [])
  const settings = draft || !voice ? undefined : voiceSettings(voice)
  let locators: Awaited<ReturnType<typeof pronunciationLocators>> | undefined // created on the first line that needs a paid take
  let spent = 0
  for (const { id, variant, name: beat, text, source } of lines.filter((e) => !selected.length || selected.includes(e.name))) {
    if (!text) throw new Error(`${beat}: write a narration line in ${source} before generating speech.`)
    // Keep the original paid fingerprint so previously generated takes work offline.
    // A pronunciation joins it only for a line it applies to, so other lines keep their takes.
    const said = rules.filter((r) => text.toLowerCase().includes(r.string_to_replace.toLowerCase()))
    const signature = draft || !voice ? { text, provider: 'say', say, rate } : { text, id: voice.id, model: voice.model, settings: voice.settings, ...(said.length && { pronunciations: said }) }
    const made = createHash('sha256').update(JSON.stringify(signature)).digest('hex').slice(0, 16)
    const files = voiceFiles(id, variant)
    const meta = path.join(publicDir, files.metadata)
    const audioPath = path.join(publicDir, files.audio)
    const transcriptPath = path.join(publicDir, files.transcript)
    const previous = [meta, audioPath, transcriptPath].every((f) => existsSync(f)) ? voiceMetaSchema.parse(JSON.parse(readFileSync(meta, 'utf8'))) : undefined
    // A draft pass over a whole film should keep finished narration for unchanged lines.
    const finished = draft && previous && previous.provider !== 'say' && previous.text === text
    if (previous && !previous.rejected && (previous.made === made || finished)) {
      console.log(`${beat}: unchanged`)
      continue
    }
    try {
      const { audio, transcript, history } = draft || !voice ? draftVoice(text, say, rate) : await paidVoice(text, voice, settings, locators ??= await pronunciationLocators(path.join(root, 'pronunciation.json'), path.basename(root), voice, rules))
      const seconds = checked(audio, transcriptSchema.parse(transcript).words)
      // The metadata goes first and comes back last, so a take is never half old and half new.
      rmSync(meta, { force: true })
      publish(path.dirname(meta), path.basename(meta), [[path.basename(audioPath), audio], [path.basename(transcriptPath), JSON.stringify(transcript, null, 2)],
        [path.basename(meta), JSON.stringify({ made, text, provider: draft ? 'say' : 'elevenlabs', voice: draft || !voice ? `say ${say}` : voice.name, seconds, ...(history && { history }) }, null, 2)]])
      if (!draft) spent += text.length
      console.log(`${beat}: ${seconds.toFixed(1)}s, ${text.length} characters`)
    } catch (error) {
      throw new Error(`${beat}: ${messageOf(error)}`, { cause: error })
    }
  }
  console.log(draft ? '0 credits (offline draft)' : `~${spent} credits`)
}
