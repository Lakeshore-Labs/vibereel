// WebVTT captions from a voice take's word timings. Words become @remotion/captions Captions, paged with its
// createTikTokStyleCaptions (a new cue after 3 s or a 0.6 s pause, and at each sentence end). Times are seconds of
// the take's audio, not of a cut.
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { parseArgs } from 'node:util'
import { createTikTokStyleCaptions, type Caption } from '@remotion/captions'
import { generatedDir, takeFilePattern, takeSchema, transcriptSchema, type TranscriptWord } from '../artifacts'
import { voiceFiles } from '../voice-files.mjs'
import { parseFile, projectId } from './load'

const sentenceEnd = /[.!?]["”’)]?$/u

// transcript.json words ({text, start, end} in seconds) as @remotion/captions Captions.
export const wordsToCaptions = (words: TranscriptWord[]): Caption[] =>
  words.filter((w) => w.type === 'word').map((w, i) => {
    const text = w.text.trim()
    const caption: Caption = {
      text: (i ? ' ' : '') + text,
      startMs: Math.round(w.start * 1000),
      endMs: Math.round(w.end * 1000),
      timestampMs: Math.round(((w.start + w.end) / 2) * 1000),
      confidence: null,
    }
    return sentenceEnd.test(text) ? { ...caption, pageBreakAfter: true } : caption
  })

const stamp = (ms: number) => {
  const t = Math.max(0, Math.round(ms))
  const pad = (n: number, w = 2) => String(n).padStart(w, '0')
  return `${pad(Math.floor(t / 3600000))}:${pad(Math.floor(t / 60000) % 60)}:${pad(Math.floor(t / 1000) % 60)}.${pad(t % 1000, 3)}`
}
const escape = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

export function toWebVtt(captions: Caption[], { combineMs = 3000, silenceMs = 600 } = {}) {
  const { pages } = createTikTokStyleCaptions({ captions, combineTokensWithinMilliseconds: combineMs, breakOnSilenceAfterMilliseconds: silenceMs })
  const cues = pages.filter((p) => p.tokens.length).map((p, i) => {
    const end = p.tokens[p.tokens.length - 1]?.toMs ?? p.startMs
    return `${i + 1}\n${stamp(p.startMs)} --> ${stamp(Math.max(end, p.startMs + 1))}\n${escape(p.text.trim())}`
  })
  return ['WEBVTT', ...cues].join('\n\n') + '\n'
}

// Writes one beat's captions.vtt from its transcript.json; returns the file.
function writeCaptions(publicDir: string, name: string) {
  const [id, variant] = name.split(':')
  projectId(id)
  if (variant !== undefined) projectId(variant, 'variant')
  const files = voiceFiles(id ?? '', variant)
  const transcript = path.join(publicDir, files.transcript)
  if (!existsSync(transcript)) throw new Error(`${name}: no voice timings at public/${files.transcript}. Run video-vibe voice . ${name} first.`)
  const { words } = transcriptSchema.parse(JSON.parse(readFileSync(transcript, 'utf8')))
  if (!words.length) throw new Error(`${name}: public/${files.transcript} has no timed words. Run video-vibe voice . ${name} again.`)
  const out = path.join(publicDir, files.captions)
  writeFileSync(out, toWebVtt(wordsToCaptions(words)))
  return out
}

// `video-vibe captions [key ...]` in a project: .video-vibe/tts/<key>-<hash8>.vtt beside each take (of the keys
// given, or all). `video-vibe captions <beat[:variant]> ... [--project dir]` in an older film: public/<id>/captions.vtt.
export function captions(argv: string[]) {
  const { positionals, values } = parseArgs({ args: argv, allowPositionals: true, options: { project: { type: 'string' } } })
  if (values.project === undefined && existsSync('video-vibe.config.yaml')) {
    const dir = path.join(generatedDir, 'tts')
    const takes = (existsSync(dir) ? readdirSync(dir) : []).flatMap((f) => {
      const key = takeFilePattern.exec(`tts/${f}`)?.groups?.key
      return key && (!positionals.length || positionals.includes(key)) ? [path.join(dir, f)] : []
    })
    if (!takes.length) throw new Error(`No voice takes${positionals.length ? ` for ${positionals.join(', ')}` : ''} in ${dir}. Run video-vibe voice first.`)
    for (const take of takes) {
      const out = take.replace(/\.json$/u, '.vtt')
      writeFileSync(out, toWebVtt(wordsToCaptions(parseFile(takeSchema, take).words)))
      console.log(out)
    }
    return
  }
  if (!positionals.length) throw new Error('Usage: video-vibe captions [key ...]  or, in an older film,  captions <beat[:variant]> ... [--project dir]')
  for (const name of positionals) console.log(writeCaptions(path.resolve(values.project ?? '.', 'public'), name))
}
