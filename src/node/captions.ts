// WebVTT captions from a voice take's word timings. Words become @remotion/captions Captions, paged with its
// createTikTokStyleCaptions (a new cue after 3 s or a 0.6 s pause, and at each sentence end). Times are seconds of
// the take's audio, not of a cut.
import { existsSync, readdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { createTikTokStyleCaptions, type Caption } from '@remotion/captions'
import { generatedDir, takeFiles, ttsFiles } from '../artifacts'
import { takeSchema, takesSchema, type Word } from './artifacts'
import { parseFile } from './load'

const sentenceEnd = /[.!?]["”’)]?$/u

// A take's words ({text, start, end} in seconds) as @remotion/captions Captions.
export const wordsToCaptions = (words: Word[]): Caption[] =>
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

// `video-vibe captions [video ...]` in a project: a .vtt beside each current take (as tts/<video>/takes.json names it)
// of the videos given, or of all. A take several videos share is written once.
export function captions(videos: string[]) {
  const tts = path.join(generatedDir, 'tts')
  const voiced = existsSync(tts) ? readdirSync(tts).filter((v) => existsSync(path.join(generatedDir, ttsFiles(v).takes))) : []
  for (const v of videos) if (!voiced.includes(v)) throw new Error(`No voice takes for ${v} in ${tts}. Run video-vibe voice ${v} first.`)
  if (!voiced.length) throw new Error(`No voice takes in ${tts}. Run video-vibe voice first.`)
  const names = new Set((videos.length ? videos : voiced).flatMap((video) => Object.values(parseFile(takesSchema, path.join(generatedDir, ttsFiles(video).takes)))))
  for (const name of names) {
    const files = takeFiles(name)
    const out = path.join(generatedDir, files.captions)
    writeFileSync(out, toWebVtt(wordsToCaptions(parseFile(takeSchema, path.join(generatedDir, files.take)).words)))
    console.log(out)
  }
}
