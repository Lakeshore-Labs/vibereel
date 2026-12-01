#!/usr/bin/env node
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { parseArgs } from 'node:util'
import { voiceFiles } from '../src/voice-files.mjs'
import { wordsFromAlignment } from './alignment.mjs'
import { draftVoice } from './draft-voice.mjs'
import { ElevenLabsClient, ElevenLabsError, ElevenLabsTimeoutError } from '@elevenlabs/elevenlabs-js'
import { VoiceSettings } from '@elevenlabs/elevenlabs-js/serialization/index.js'

const chooseVoice = 'Set voice.id in brand.json to a voice available to this account, or use --draft.'
const planFix = 'Use a plan that includes this voice. ' + chooseVoice

// The official SDK: typed errors, and retries with backoff for 408, 429 and 5xx.
let client
function elevenlabs(voice) {
  const apiKey = process.env.ELEVENLABS_API_KEY
  if (!apiKey) throw new Error(`Set ELEVENLABS_API_KEY to use ElevenLabs voice ${voice.id}, or use --draft.`)
  return client ??= new ElevenLabsClient({apiKey, maxRetries: 3})
}

// One SDK call, with a failure explained as what to change.
async function request(voice, action, call) {
  const label = `ElevenLabs ${action} for voice ${voice.id}`
  const sdk = elevenlabs(voice)
  try {
    return await call(sdk)
  } catch (error) {
    if (!(error instanceof ElevenLabsError) || error instanceof ElevenLabsTimeoutError || error.statusCode === undefined) {
      throw new Error(`${label} failed: ${error.message}. Check your connection and retry.`)
    }
    const status = error.statusCode
    const detail = error.body?.detail
    const code = detail?.status ?? detail?.code ?? ''
    let fix
    if (/quota|character_limit|credit/.test(code)) fix = 'Check the credit balance and limits for this key, or use --draft.'
    else if (status === 402 || /paid|payment|subscription/.test(code)) fix = planFix
    // A dictionary belongs to one workspace: a key from another sees a committed pronunciation.json's id as missing.
    else if (status === 404 && action.includes('pronunciation')) fix = 'pronunciation.json names a dictionary this key’s workspace cannot see. Delete pronunciation.json to create one for this workspace.'
    else if (status === 404 || code === 'voice_not_found') fix = chooseVoice
    else if (status === 403 || code === 'missing_permissions') fix = `Check this key’s ${action} permission and workspace access.`
    else if (status === 401) fix = 'Check ELEVENLABS_API_KEY and the workspace that issued it.'
    else if (status === 429 || status >= 500) fix = 'Retry later.'
    else fix = 'Check the narration, pronunciations and voice model settings in brand.json.'
    throw new Error(`${label} failed (HTTP ${status}${code ? ', ' + code : ''}). ${fix}`)
  }
}

async function preflightVoice(voice) {
  const info = await request(voice, 'voices read', c => c.voices.get(voice.id))
  const {tier} = await request(voice, 'user read', c => c.user.subscription.get())
  if (info.voiceId !== voice.id || !tier) throw new Error(`Could not verify ElevenLabs voice ${voice.id} and subscription. ${chooseVoice}`)
  if (info.availableForTiers?.length && !info.availableForTiers.includes(tier)) {
    throw new Error(`ElevenLabs voice ${voice.id} is unavailable on the ${tier} plan. ${planFix}`)
  }
  if (tier === 'free') {
    // Community voices can be visible in My Voices but cannot be used through the API on Free.
    const {voices} = await request(voice, 'voices read', c => c.voices.search({voiceIds: voice.id, voiceType: 'community', includeTotalCount: false}))
    if (voices.some(v => v.voiceId === voice.id)) throw new Error(`ElevenLabs library voice ${voice.id} requires a paid API plan. ${planFix}`)
  }
  console.log(`Voice ${voice.id} is visible to this key and available on the ${tier} plan. Speech permission is checked during generation. 0 credits.`)
}

// brand.json voice.pronunciations, [{string_to_replace, alias}], as an ElevenLabs pronunciation dictionary. Its id and
// version are cached in pronunciation.json beside brand.json with the rules they hold; changed rules replace the
// dictionary's rules (a new version) instead of creating another dictionary.
function pronunciationRules(voice) {
  const rules = voice.pronunciations ?? []
  if (!Array.isArray(rules) || rules.some(r => typeof r?.string_to_replace !== 'string' || !r.string_to_replace || typeof r.alias !== 'string')) {
    throw new Error('voice.pronunciations in brand.json must be a list of {"string_to_replace": "...", "alias": "..."}.')
  }
  return rules.map(({string_to_replace, alias}) => ({string_to_replace, alias}))
}

async function pronunciationLocators(root, voice, rules) {
  if (!rules.length) return []
  const file = path.join(root, 'pronunciation.json')
  let dictionary = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {}
  if (JSON.stringify(dictionary.rules) !== JSON.stringify(rules)) {
    const sdkRules = rules.map(r => ({type: 'alias', stringToReplace: r.string_to_replace, alias: r.alias}))
    const {id, versionId} = await request(voice, 'pronunciation dictionary write', c => dictionary.id
      ? c.pronunciationDictionaries.rules.set(dictionary.id, {rules: sdkRules})
      : c.pronunciationDictionaries.createFromRules({name: `video-vibe ${path.basename(root)}`, rules: sdkRules}))
    dictionary = {id, versionId, rules}
    writeFileSync(file, JSON.stringify(dictionary, null, 2) + '\n')
  }
  return [{pronunciationDictionaryId: dictionary.id, versionId: dictionary.versionId}]
}

// brand.json keeps the API's names (similarity_boost); the SDK's request takes its own (similarityBoost) and would
// drop the others silently. Its serializer converts them and rejects a misspelt key.
function voiceSettings(voice) {
  if (!voice.settings) return undefined
  try {
    return VoiceSettings.parseOrThrow(voice.settings)
  } catch (error) {
    throw new Error(`voice.settings in brand.json: ${error.message}. Use the API's names, such as similarity_boost.`)
  }
}

// One paid call: speech and its character timings together. The history item re-downloads the audio for free.
async function paidVoice(text, voice, settings, locators) {
  const action = locators.length ? 'text-to-speech with pronunciation dictionary' : 'text-to-speech'
  const {data, rawResponse} = await request(voice, action, c => c.textToSpeech.convertWithTimestamps(voice.id, {
    text, modelId: voice.model, voiceSettings: settings, outputFormat: 'mp3_44100_128',
    ...(locators.length && {pronunciationDictionaryLocators: locators}),
  }).withRawResponse())
  const history = rawResponse.headers.get('history-item-id') || undefined
  return {audio: Buffer.from(data.audioBase64 ?? '', 'base64'), transcript: {text, words: wordsFromAlignment(data)}, history}
}

// Download a take's audio again from its ElevenLabs history item (0 credits); its timings are already on disk.
async function restoreVoice(root, voice, names) {
  for (const name of names) {
    const [id, variant] = name.split(':')
    const files = voiceFiles(id, variant)
    const meta = path.join(root, 'public', files.metadata)
    const made = existsSync(meta) && JSON.parse(readFileSync(meta, 'utf8'))
    if (!made?.history) throw new Error(`${name}: public/${files.metadata} names no ElevenLabs history item. Run voice ${name} to generate it.`)
    if (!existsSync(path.join(root, 'public', files.transcript))) throw new Error(`${name}: public/${files.transcript} is missing. Run voice ${name} to generate it.`)
    const stream = await request(voice, 'history read', c => c.history.getAudio(made.history))
    const audio = Buffer.from(await new Response(stream).arrayBuffer())
    if (!audio.length) throw new Error(`${name}: ElevenLabs history item ${made.history} returned no audio.`)
    const audioPath = path.join(root, 'public', files.audio)
    writeFileSync(audioPath + '.pending', audio)
    renameSync(audioPath + '.pending', audioPath)
    console.log(`${name}: restored from history item ${made.history}`)
  }
  console.log('0 credits (history download)')
}

async function main() {
  const {values: {draft, preflight, restore = []}, positionals: [project, ...selected]} = parseArgs({
    options: {draft: {type: 'boolean'}, preflight: {type: 'boolean'}, restore: {type: 'string', multiple: true}}, allowPositionals: true,
  })
  if (!project || [draft, preflight, restore.length].filter(Boolean).length > 1) {
    throw new Error('Usage: voice <project directory> [beat[:variant] ...] [--draft | --preflight | --restore beat[:variant]]')
  }
  const root = path.resolve(project)
  const voice = draft ? null : JSON.parse(readFileSync(path.join(root, 'brand.json'), 'utf8')).voice
  if (!draft && !voice?.id) throw new Error('Configure the ElevenLabs voice.id in brand.json, or use --draft.')
  if (preflight) return preflightVoice(voice)
  if (restore.length) return restoreVoice(root, voice, [...restore, ...selected])
  const say = process.env.SAY_VOICE || 'Samantha'
  const rate = process.env.SAY_RATE || '175'
  if (draft && !/^[1-9]\d*$/.test(rate)) throw new Error('Set SAY_RATE to a positive number of words per minute.')
  const entries = readdirSync(path.join(root, 'beats'), {withFileTypes: true}).filter(d => d.isDirectory()).flatMap(({name: id}) =>
    readdirSync(path.join(root, 'beats', id)).flatMap(file => {
      const match = /^vo(?:\.([\w-]+))?\.txt$/.exec(file)
      if (!match) return []
      const variant = match[1]
      return [{id, file, variant, name: variant ? `${id}:${variant}` : id}]
    }))
  for (const name of selected) if (!entries.some(e => e.name === name)) throw new Error(`Unknown narration: ${name}`)
  const rules = draft ? [] : pronunciationRules(voice)
  const settings = draft ? undefined : voiceSettings(voice)
  let locators // created on the first line that needs a paid take
  let spent = 0
  for (const {id, variant, name: beat, file} of entries.filter(e => !selected.length || selected.includes(e.name))) {
    const text = readFileSync(path.join(root, 'beats', id, file), 'utf8').trim()
    if (!text) throw new Error(`${beat}: write a narration line in beats/${id}/${file} before generating speech.`)
    // Keep the original paid fingerprint so previously generated takes work offline.
    // A pronunciation joins it only for a line it applies to, so other lines keep their takes.
    const said = rules.filter(r => text.toLowerCase().includes(r.string_to_replace.toLowerCase()))
    const signature = draft ? {text, provider: 'say', say, rate} : {text, id: voice.id, model: voice.model, settings: voice.settings, ...(said.length && {pronunciations: said})}
    const made = createHash('sha256').update(JSON.stringify(signature)).digest('hex').slice(0, 16)
    const files = voiceFiles(id, variant)
    const meta = path.join(root, 'public', files.metadata)
    const audioPath = path.join(root, 'public', files.audio)
    const transcriptPath = path.join(root, 'public', files.transcript)
    const previous = [meta, audioPath, transcriptPath].every(f => existsSync(f)) && JSON.parse(readFileSync(meta, 'utf8'))
    // A draft pass over a whole film should keep finished narration for unchanged lines.
    const finished = draft && previous && previous.provider !== 'say' && previous.text === text
    if (previous && !previous.rejected && (previous.made === made || finished)) {
      console.log(`${beat}: unchanged`)
      continue
    }
    // Serialize writers for this variant. Stage complete files, then publish the metadata last.
    mkdirSync(path.dirname(meta), {recursive: true})
    const stage = meta + '.pending'
    try {
      mkdirSync(stage)
    } catch (error) {
      if (error.code === 'EEXIST') throw new Error(`${beat}: a voice take is already in progress. If the previous process stopped, remove ${stage} and retry.`)
      throw error
    }
    try {
      const {audio, transcript, history} = draft ? draftVoice(text, say, rate) : await paidVoice(text, voice, settings, locators ??= await pronunciationLocators(root, voice, rules))
      const seconds = transcript.words?.reduce((end, w) => Math.max(end, w.end), 0)
      if (!audio.length || !(seconds > 0 && Number.isFinite(seconds))) throw new Error('Missing audio or timed words. Check the narration and try again.')
      writeFileSync(path.join(stage, 'audio'), audio)
      writeFileSync(path.join(stage, 'transcript'), JSON.stringify(transcript, null, 2))
      writeFileSync(path.join(stage, 'meta'), JSON.stringify({made, text, provider: draft ? 'say' : 'elevenlabs', voice: draft ? `say ${say}` : voice.name, seconds, ...(history && {history})}, null, 2))
      rmSync(meta, {force: true})
      renameSync(path.join(stage, 'audio'), audioPath)
      renameSync(path.join(stage, 'transcript'), transcriptPath)
      renameSync(path.join(stage, 'meta'), meta)
      if (!draft) spent += text.length
      console.log(`${beat}: ${seconds.toFixed(1)}s, ${text.length} characters`)
    } catch (error) {
      throw new Error(`${beat}: ${error.message}`)
    } finally {
      rmSync(stage, {recursive: true, force: true})
    }
  }
  console.log(draft ? '0 credits (offline draft)' : `~${spent} credits`)
}

try {
  await main()
} catch (error) {
  console.error(error.message)
  // A request that failed before a response leaves the SDK's 240 s timeout timer running: exit now instead.
  process.exit(1)
}
