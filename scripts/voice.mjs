#!/usr/bin/env node
// node scripts/voice.mjs <project> [beat[:variant] ...]
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { voiceFiles } from '../src/voice-files.mjs'

const [project, ...selected] = process.argv.slice(2)
if (!project) throw new Error('Usage: voice <project directory> [beat[:variant] ...]')
const root = path.resolve(project)
const { voice } = JSON.parse(readFileSync(path.join(root, 'brand.json'), 'utf8'))
const entries = readdirSync(path.join(root, 'beats'), { withFileTypes: true }).filter(d => d.isDirectory()).flatMap(({ name: id }) =>
  readdirSync(path.join(root, 'beats', id)).flatMap(file => {
    const match = /^vo(?:\.([\w-]+))?\.txt$/.exec(file)
    if (!match) return []
    const variant = match[1]
    return [{ id, file, variant, name: variant ? `${id}:${variant}` : id }]
  }))
for (const name of selected) if (!entries.some(e => e.name === name)) throw new Error(`Unknown narration: ${name}`)
let spent = 0
for (const { id, variant, name: beat, file } of entries.filter(e => !selected.length || selected.includes(e.name))) {
  const text = readFileSync(path.join(root, 'beats', id, file), 'utf8').trim()
  const made = createHash('sha256').update(JSON.stringify({ text, id: voice.id, model: voice.model, settings: voice.settings })).digest('hex').slice(0, 16)
  const files = voiceFiles(id, variant)
  const meta = path.join(root, 'public', files.metadata)
  const audioPath = path.join(root, 'public', files.audio)
  const transcriptPath = path.join(root, 'public', files.transcript)
  if ([meta, audioPath, transcriptPath].every(f => existsSync(f)) && JSON.parse(readFileSync(meta, 'utf8')).made === made) {
    console.log(`${beat}: unchanged`)
    continue
  }
  const key = process.env.ELEVENLABS_API_KEY
  if (!key) throw new Error('Set ELEVENLABS_API_KEY to generate new speech')
  mkdirSync(path.dirname(meta), { recursive: true })

  const speech = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voice.id}?output_format=mp3_44100_128`, {
    method: 'POST', headers: { 'xi-api-key': key, 'content-type': 'application/json' },
    body: JSON.stringify({ text, model_id: voice.model, voice_settings: voice.settings }),
  })
  if (!speech.ok) throw new Error(`${beat}: speech ${speech.status} ${await speech.text()}`)
  const audio = Buffer.from(await speech.arrayBuffer())
  spent += text.length

  const form = new FormData()
  form.append('model_id', voice.transcribe)
  form.append('file', new Blob([audio], { type: 'audio/mpeg' }), 'vo.mp3')
  const heard = await fetch('https://api.elevenlabs.io/v1/speech-to-text', { method: 'POST', headers: { 'xi-api-key': key }, body: form })
  if (!heard.ok) throw new Error(`${beat}: transcript ${heard.status} ${await heard.text()}`)
  const transcript = await heard.json()
  writeFileSync(audioPath, audio)
  writeFileSync(transcriptPath, JSON.stringify(transcript, null, 2))
  const seconds = Math.max(...transcript.words.map((w) => w.end))
  writeFileSync(meta, JSON.stringify({ made, text, voice: voice.name, seconds }, null, 2))
  console.log(`${beat}: ${seconds.toFixed(1)}s, ${text.length} characters`)
}
console.log(`~${spent} credits`)
