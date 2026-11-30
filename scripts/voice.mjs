#!/usr/bin/env node
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { parseArgs } from 'node:util'
import { voiceFiles } from '../src/voice-files.mjs'
import { draftVoice } from './draft-voice.mjs'

const chooseVoice = 'Set voice.id in brand.json to a voice available to this account, or use --draft.'
const planFix = 'Use a plan that includes this voice. ' + chooseVoice

async function request(voice, endpoint, action, options = {}) {
  const key = process.env.ELEVENLABS_API_KEY
  if (!key) throw new Error(`Set ELEVENLABS_API_KEY to use ElevenLabs voice ${voice.id}, or use --draft.`)
  const label = `ElevenLabs ${action} for voice ${voice.id}`
  let response
  try {
    response = await fetch('https://api.elevenlabs.io' + endpoint, {...options, headers: {...options.headers, 'xi-api-key': key}})
  } catch (error) {
    throw new Error(`${label} failed: ${error.message}. Check your connection and retry.`)
  }
  if (response.ok) return response
  const detail = (await response.json().catch(() => null))?.detail
  const code = detail?.status ?? detail?.code ?? ''
  let fix
  if (/quota|character_limit|credit/.test(code)) fix = 'Check the credit balance and limits for this key, or use --draft.'
  else if (response.status === 402 || /paid|payment|subscription/.test(code)) fix = planFix
  else if (response.status === 404 || code === 'voice_not_found') fix = chooseVoice
  else if (response.status === 403 || code === 'missing_permissions') fix = `Check this key’s ${action} permission and workspace access.`
  else if (response.status === 401) fix = 'Check ELEVENLABS_API_KEY and the workspace that issued it.'
  else if (response.status === 429 || response.status >= 500) fix = 'Retry later.'
  else fix = 'Check the narration and voice model settings in brand.json.'
  throw new Error(`${label} failed (HTTP ${response.status}${code ? ', ' + code : ''}). ${fix}`)
}

async function preflightVoice(voice) {
  const info = await (await request(voice, '/v1/voices/' + encodeURIComponent(voice.id), 'voices read')).json()
  const {tier} = await (await request(voice, '/v1/user/subscription', 'user read')).json()
  if (info.voice_id !== voice.id || !tier) throw new Error(`Could not verify ElevenLabs voice ${voice.id} and subscription. ${chooseVoice}`)
  if (info.available_for_tiers?.length && !info.available_for_tiers.includes(tier)) {
    throw new Error(`ElevenLabs voice ${voice.id} is unavailable on the ${tier} plan. ${planFix}`)
  }
  if (tier === 'free') {
    // Community voices can be visible in My Voices but cannot be used through the API on Free.
    const query = new URLSearchParams({voice_ids: voice.id, voice_type: 'community', include_total_count: 'false'})
    const {voices} = await (await request(voice, '/v2/voices?' + query, 'voices read')).json()
    if (voices.some(v => v.voice_id === voice.id)) throw new Error(`ElevenLabs library voice ${voice.id} requires a paid API plan. ${planFix}`)
  }
  console.log(`Voice ${voice.id} is visible to this key and available on the ${tier} plan. Speech and transcription permissions are checked during generation. 0 credits.`)
}

async function paidVoice(text, voice) {
  if (!voice.transcribe) throw new Error('Set voice.transcribe to a speech-to-text model in brand.json before generating paid speech.')
  const speech = await request(voice, `/v1/text-to-speech/${encodeURIComponent(voice.id)}?output_format=mp3_44100_128`, 'text-to-speech', {
    method: 'POST', headers: {'content-type': 'application/json'},
    body: JSON.stringify({text, model_id: voice.model, voice_settings: voice.settings}),
  })
  const audio = Buffer.from(await speech.arrayBuffer())
  const form = new FormData()
  form.append('model_id', voice.transcribe)
  form.append('file', new Blob([audio], {type: 'audio/mpeg'}), 'vo.mp3')
  const heard = await request(voice, '/v1/speech-to-text', 'speech-to-text', {method: 'POST', body: form})
  return {audio, transcript: await heard.json()}
}

async function main() {
  const {values: {draft, preflight}, positionals: [project, ...selected]} = parseArgs({
    options: {draft: {type: 'boolean'}, preflight: {type: 'boolean'}}, allowPositionals: true,
  })
  if (!project || (draft && preflight)) throw new Error('Usage: voice <project directory> [beat[:variant] ...] [--draft | --preflight]')
  const root = path.resolve(project)
  const voice = draft ? null : JSON.parse(readFileSync(path.join(root, 'brand.json'), 'utf8')).voice
  if (!draft && !voice?.id) throw new Error('Configure the ElevenLabs voice.id in brand.json, or use --draft.')
  if (preflight) return preflightVoice(voice)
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
  let spent = 0
  for (const {id, variant, name: beat, file} of entries.filter(e => !selected.length || selected.includes(e.name))) {
    const text = readFileSync(path.join(root, 'beats', id, file), 'utf8').trim()
    if (!text) throw new Error(`${beat}: write a narration line in beats/${id}/${file} before generating speech.`)
    // Keep the original paid fingerprint so previously generated takes work offline.
    const signature = draft ? {text, provider: 'say', say, rate} : {text, id: voice.id, model: voice.model, settings: voice.settings}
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
      const {audio, transcript} = draft ? draftVoice(text, say, rate) : await paidVoice(text, voice)
      const seconds = transcript.words?.reduce((end, w) => Math.max(end, w.end), 0)
      if (!audio.length || !(seconds > 0 && Number.isFinite(seconds))) throw new Error('Missing audio or timed words. Check the narration and try again.')
      writeFileSync(path.join(stage, 'audio'), audio)
      writeFileSync(path.join(stage, 'transcript'), JSON.stringify(transcript, null, 2))
      writeFileSync(path.join(stage, 'meta'), JSON.stringify({made, text, provider: draft ? 'say' : 'elevenlabs', voice: draft ? `say ${say}` : voice.name, seconds}, null, 2))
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
  process.exitCode = 1
}
