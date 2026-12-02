// Narration: each line of videos/<slug>/narration.yaml voiced once with ElevenLabs (official SDK; speech and character
// timings in one call), or as an offline draft with macOS say, into .vibereel/tts/. A take is staged and published
// all or nothing, and a line whose take is current is skipped.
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
import { generatedDir, takeFiles, ttsFiles } from '../artifacts'
import { takeSchema, takesSchema, type Take, type Word } from './artifacts'
import { narrationSchema, type Voice } from '../config'
import { messageOf, parseFile, readConfig } from './load'
import { draftNeedsMac, missingTool, needTools } from './prereq'

type Rule = NonNullable<Voice['pronunciations']>[number]

const chooseVoice = 'Set voice.id in vibereel.config.yaml to a voice available to this account, or use --draft.'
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
  const dir = mkdtempSync(path.join(tmpdir(), 'vibereel-say-'))
  const run = (command: string, args: string[], input?: string) => {
    try {
      return execFileSync(command, args, { cwd: dir, ...(input === undefined ? {} : { input }), encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] })
    } catch (error) {
      const e = z.object({ code: z.string().optional(), stderr: z.string().optional(), message: z.string().optional() }).loose().safeParse(error)
      if (e.success && e.data.code === 'ENOENT') throw new Error(command === 'say' ? draftNeedsMac : missingTool(command), { cause: error })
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
  if (!apiKey) throw new Error(`ELEVENLABS_API_KEY is not set: add it to .env to use ElevenLabs voice ${voice.id}, or use --draft for a free macOS draft.`)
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
// cached in `file` (.vibereel/tts/pronunciation.json) with the rules
// they hold; changed rules replace the dictionary's rules (a new version) instead of creating another dictionary.
async function pronunciationLocators(file: string, name: string, voice: Voice, rules: Rule[]) {
  if (!rules.length) return []
  let dictionary = existsSync(file) ? dictionaryFile.parse(JSON.parse(readFileSync(file, 'utf8'))) : {}
  if (JSON.stringify(dictionary.rules) !== JSON.stringify(rules)) {
    const sdkRules = rules.map((r) => ({ type: 'alias' as const, stringToReplace: r.string_to_replace, alias: r.alias }))
    const existing = dictionary.id
    const { id, versionId } = await request(voice, 'pronunciation dictionary write', (c) => existing
      ? c.pronunciationDictionaries.rules.set(existing, { rules: sdkRules })
      : c.pronunciationDictionaries.createFromRules({ name: `vibereel ${name}`, rules: sdkRules }))
    dictionary = { id, versionId, rules }
    mkdirSync(path.dirname(file), { recursive: true })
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

// What a line sounds like to the voice: its pronunciation aliases applied, so a rule changes only the lines it touches.
const spoken = (text: string, rules: Rule[]) => rules.reduce((t, r) => t.replace(new RegExp(r.string_to_replace.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'giu'), r.alias), text)

// A take's name: sha256 of what makes its audio, the line after pronunciations and the provider, voice, model and
// settings (a draft's: say's voice and rate). The same line in any video of the project names the same take.
export function takeName(text: string, voice: Voice | undefined, say?: { voice: string; rate: string }) {
  const signature = say ? { text, provider: 'say', voice: say.voice, rate: say.rate } : { text: spoken(text, voice?.pronunciations ?? []), provider: 'elevenlabs', voice: voice?.id, model: voice?.model, settings: voice?.settings }
  return createHash('sha256').update(JSON.stringify(signature)).digest('hex').slice(0, 8)
}

// Takes made before they were shared, tts/<video>/<key>-<hash8>.mp3, .json and .vtt, have the same hash: they move to
// tts/<hash8>.* (unless that take is there already) and each video's takes.json names them by hash, so none is voiced
// again. Every video's, before any line is planned, as one video's old take may be another's line.
function adoptVideoTakes() {
  const tts = path.join(generatedDir, 'tts')
  for (const video of existsSync(tts) ? readdirSync(tts, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name) : []) adoptTakesOf(video)
}
function adoptTakesOf(video: string) {
  const dir = path.join(generatedDir, ttsFiles(video).dir)
  for (const file of readdirSync(dir)) {
    const [, hash, ext] = /^[\w-][\w.-]*-([0-9a-f]{8})\.(mp3|json|vtt)$/u.exec(file) ?? []
    const to = hash && path.join(generatedDir, 'tts', `${hash}.${ext}`)
    if (to && !existsSync(to)) renameSync(path.join(dir, file), to)
  }
  const takes = path.join(generatedDir, ttsFiles(video).takes)
  if (!existsSync(takes)) return
  const named = parseFile(z.record(z.string(), z.string()), takes)
  if (takesSchema.safeParse(named).success) return
  writeFileSync(takes, JSON.stringify(Object.fromEntries(Object.entries(named).map(([key, name]) => [key, name.slice(-8)])), null, 2) + '\n')
}

// `vibereel voice [video ...] [--draft | --preflight | --restore video/key]`, in a project: each line of
// videos/<video>/narration.yaml, voiced into .vibereel/tts/<hash8>.mp3 and .json (takeName), so a take is made once,
// for every video that says the line, and reused while the line and voice stay the same. tts/<video>/takes.json names
// each line's take for the current config, which is what the video plays: it is written before anything is voiced
// (for the lines whose take exists) and after each new take, so it never names a take of another config. A draft is not made for a line whose
// named take is a paid take of the same text; that take stays named.
export async function voice(argv: string[]) {
  const usage = 'Usage: vibereel voice [video ...] [--draft | --preflight | --restore video/key], in a project (where vibereel.config.yaml is)'
  const { values, positionals: selected } = parseArgs({
    args: argv, options: { draft: { type: 'boolean' }, preflight: { type: 'boolean' }, restore: { type: 'string', multiple: true } }, allowPositionals: true,
  })
  const { draft = false, preflight = false, restore = [] } = values
  if ([draft, preflight, restore.length].filter(Boolean).length > 1 || !existsSync('vibereel.config.yaml')) throw new Error(usage)
  if (draft && process.platform !== 'darwin') throw new Error(draftNeedsMac)
  if (draft) needTools('ffmpeg', 'ffprobe')
  const config = draft ? undefined : readConfig().voice
  if (!draft && !config) throw new Error('Configure voice.id in vibereel.config.yaml, or use --draft.')
  const at = (file: string) => path.join(generatedDir, file)
  if (preflight && config) return preflightVoice(config)
  adoptVideoTakes()
  const current = (video: string) => existsSync(at(ttsFiles(video).takes)) ? parseFile(takesSchema, at(ttsFiles(video).takes)) : {}
  if (restore.length && config) {
    // The current take's audio, downloaded again from its ElevenLabs history item (0 credits); its timings are on disk.
    for (const name of restore) {
      const [video = '', key = ''] = name.split('/')
      const take = current(video)[key]
      const files = take === undefined ? undefined : takeFiles(take)
      const history = files && existsSync(at(files.take)) ? parseFile(takeSchema, at(files.take)).history : undefined
      if (!files || !history) throw new Error(`${name}: no current paid take names an ElevenLabs history item (use video/key, as in tts/<video>/takes.json). Run voice to generate it.`)
      const stream = await request(config, 'history read', (c) => c.history.getAudio(history))
      const audio = Buffer.from(await new Response(stream).arrayBuffer())
      if (!audio.length) throw new Error(`${name}: ElevenLabs history item ${history} returned no audio.`)
      publish(at('tts'), take ?? key, [[path.basename(files.audio), audio]])
      console.log(`${name}: restored from history item ${history}`)
    }
    console.log('0 credits (history download)')
    return
  }
  const videos = existsSync('videos') ? readdirSync('videos').filter((v) => existsSync(path.join('videos', v, 'narration.yaml'))) : []
  for (const v of selected) if (!videos.includes(v)) throw new Error(`No videos/${v}/narration.yaml`)
  // A draft's macOS say voice and rate, from SAY_VOICE and SAY_RATE.
  const say = draft ? { voice: process.env.SAY_VOICE || 'Samantha', rate: process.env.SAY_RATE || '175' } : undefined
  if (say && !/^[1-9]\d*$/.test(say.rate)) throw new Error('Set SAY_RATE to a positive number of words per minute.')
  const rules: Rule[] = config?.pronunciations ?? []
  const made = (name: string) => existsSync(at(takeFiles(name).audio)) && existsSync(at(takeFiles(name).take))
  const settings = config && voiceSettings(config)
  let locators: Awaited<ReturnType<typeof pronunciationLocators>> | undefined // created on the first line that needs a paid take
  let spent = 0
  // The plan, before anything is voiced: each selected video's lines and their takes for this config, made or not.
  const plans = videos.filter((v) => !selected.length || selected.includes(v)).map((video) => {
    const lines = Object.entries(parseFile(narrationSchema, path.join('videos', video, 'narration.yaml'), (f) => parse(readFileSync(f, 'utf8'))))
    const previous = current(video)
    const takes = lines.map(([key, text]) => {
      const name = takeName(text, config, say)
      if (made(name)) return { key, text, name, made: true }
      // A draft pass keeps the paid take of this line that is named now.
      const named = previous[key]
      if (say && named !== undefined && made(named)) {
        const take = parseFile(takeSchema, at(takeFiles(named).take))
        if (take.provider === 'elevenlabs' && take.text === text) return { key, text, name: named, made: true }
      }
      return { key, text, name, made: false }
    })
    return { video, takes, index: Object.fromEntries(takes.filter((t) => t.made).map((t) => [t.key, t.name])) }
  })
  // Each line is reported, unchanged or to voice (once, however many videos say it), and each video's takes.json
  // names the takes that are made; a paid pass with no key stops here, having spent nothing.
  const todo = new Map<string, number>()
  for (const { video, takes } of plans) {
    for (const { key, text, name, made: exists } of takes) {
      if (exists) console.log(`${video}/${key}: unchanged`)
      else console.log(`${video}/${key}: ${todo.has(name) ? `shares ${name}` : `to voice, ${text.length} characters`}`)
      if (!exists) todo.set(name, text.length)
    }
  }
  const writeIndex = (video: string, index: Record<string, string>) => { publish(at(ttsFiles(video).dir), 'takes', [['takes.json', JSON.stringify(index, null, 2) + '\n']]) }
  for (const { video, index } of plans) writeIndex(video, index)
  if (todo.size && !say && !process.env.ELEVENLABS_API_KEY) {
    const credits = [...todo.values()].reduce((n, c) => n + c, 0)
    throw new Error(`${todo.size} line${todo.size > 1 ? 's' : ''} to voice (~${credits} credits). ELEVENLABS_API_KEY is not set: add it to .env to use ElevenLabs voice ${config?.id ?? ''}, or use --draft for a free macOS draft.`)
  }
  for (const { video, takes, index } of plans) {
    for (const { key, text, name, made: exists } of takes) {
      if (exists) continue
      // Made since the plan, for another key with the same line.
      if (made(name)) {
        index[key] = name
        writeIndex(video, index)
        continue
      }
      const files = takeFiles(name)
      try {
        const voiced = say ? draftVoice(text, say.voice, say.rate) : config && await paidVoice(text, config, settings, locators ??= await pronunciationLocators(at('tts/pronunciation.json'), path.basename(process.cwd()), config, rules))
        if (!voiced) continue
        const seconds = voiced.transcript.words.reduce((end, w) => Math.max(end, w.end), 0)
        if (!voiced.audio.length || !(seconds > 0 && Number.isFinite(seconds))) throw new Error('Missing audio or timed words. Check the narration and try again.')
        const take: Take = {
          text, words: voiced.transcript.words, seconds, provider: say ? 'say' : 'elevenlabs', voice: say ? `say ${say.voice}` : config?.name ?? config?.id ?? '',
          ...(config?.model && !say ? { model: config.model } : {}), ...(voiced.history ? { history: voiced.history } : {}), made: new Date().toISOString(),
        }
        publish(at('tts'), name, [[path.basename(files.audio), voiced.audio], [path.basename(files.take), JSON.stringify(takeSchema.parse(take), null, 2)]])
        index[key] = name
        writeIndex(video, index)
        if (!say) spent += text.length
        console.log(`${files.audio}: ${seconds.toFixed(1)}s, ${text.length} characters`)
      } catch (error) {
        throw new Error(`${video}/${key}: ${messageOf(error)}`, { cause: error })
      }
    }
  }
  console.log(say ? '0 credits (offline draft)' : `~${spent} credits`)
}
