import type { ReactNode } from 'react'
import type { Word } from './film'
import type { Caption } from './components/snap-cn/word-captions'

export type Kind = 'fade' | 'zoom' | 'whip' | 'rise' | 'collapse' | 'drop' | 'cut' | 'none'
export type Cue = { at: number; say: string; caption?: false }
// Part-relative frames. A caption lasts until the next one or the end of the part.
export type CaptionCue = { at: number; line: string }
export type Part = {
  len: number; el: ReactNode; enter?: Kind; exit?: Kind; origin?: string
  caption?: boolean | string | CaptionCue[]; captionAccent?: boolean
  say?: string | Cue[]; keep?: boolean | number; settle?: boolean
  endHoldFrames?: number // additional frames on the final picture, without an exit
}
export type ResolvedPart = Part & { freezeAt?: number }

export function captionIntervals(cues: CaptionCue[], len: number) {
  return cues.flatMap(({ at, line }, i) => {
    if (!Number.isInteger(at) || (i > 0 && at < cues[i - 1].at)) {
      throw new Error('Caption cues must use increasing part-relative frame numbers')
    }
    const from = Math.max(0, at)
    const to = Math.min(len, cues[i + 1]?.at ?? len)
    return to > from ? [{ from, to, line }] : []
  })
}

// A phrase of the voice-over placed in the beat: frames `from` (beat-relative), the audio [a, b] seconds of vo.mp3,
// its words as captions timed from the slice's start, its text, and the part it plays over. `est`: no voice, its
// length estimated from the line (cue.wordSec a word), so it times the part and its caption but plays no audio.
export type Slice = { from: number; a: number; b: number; words: Caption[]; say: string; part: number; est?: boolean; caption?: false }

type Timing = {
  fps: number
  overlap: number
  cue: { lead: number; pad: number; breath: number; afterPhrase: number; wordSec: number }
}

export function createTimeline({ fps, overlap: OV, cue }: Timing) {
  const sec = (seconds: number) => Math.round(seconds * fps)
  const partsLength = (parts: { len: number }[]) => parts.reduce((n, x) => n + x.len, 0) - (parts.length - 1) * OV
  const starts = (parts: { len: number }[]) => {
    let nextStart = 0
    return parts.map(({ len }) => {
      const start = nextStart
      nextStart += len - OV
      return start
    })
  }

  const tokens = (s: string) => s.toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, ' ').trim().split(' ').filter(Boolean)

  // Each phrase's words in the transcript, in order, matched by their letters (case, punctuation and how words
  // are split aside: "sign-in" heard as one word, "sign in to" heard as "sign into").
  const letters = (s: string) => tokens(s).join('')
  const phrases = (words: Word[], says: string[]) => {
    const ws = words.filter((w) => w.type === 'word')
    let k = 0
    const found = says.map((say) => {
      const want = letters(say)
      const got: Word[] = []
      while (letters(got.map((w) => w.text).join(' ')).length < want.length && k < ws.length) got.push(ws[k++])
      if (!got.length || letters(got.map((w) => w.text).join(' ')).length < want.length) throw new Error(`voice-over ran out of words at "${say}"; re-voice the beat`)
      const heard = letters(got.map((w) => w.text).join(' '))
      if (heard !== want) console.warn(`cue "${say}" heard as "${got.map((w) => w.text).join(' ')}"`)
      return got
    })
    return found.map((got, i) => {
      const a = Math.max(0, got[0].start - cue.pad, i ? found[i - 1][found[i - 1].length - 1].end : 0)
      const b = Math.min(got[got.length - 1].end + cue.pad, i < found.length - 1 ? found[i + 1][0].start : Infinity)
      // The phrase's own closing mark, where the transcript dropped it.
      const mark = /[.,!?;:]$/.test(got[got.length - 1].text) ? '' : says[i].match(/[.,!?;:]$/)?.[0] ?? ''
      const caps = got.map((w, j) => ({ text: (j ? ' ' : '') + w.text + (j === got.length - 1 ? mark : ''), startMs: (w.start - a) * 1000, endMs: (w.end - a) * 1000, timestampMs: ((w.start + w.end) / 2 - a) * 1000, confidence: null }))
      return { a, b, words: caps }
    })
  }

  // The beat as voiced (or, unvoiced, as its phrases would be spoken at cue.wordSec a word): each phrase plays when
  // its cue comes (never over the last); a part with a phrase holds it plus a breath and ends `afterPhrase` after its
  // last one, unless it `keep`s (true: as designed; a number: at least that many frames, where footage finishes an action).
  const timeline = (input: Part[], line: string, words?: Word[] | null): { parts: ResolvedPart[]; slices: Slice[] } => {
    const parts: ResolvedPart[] = input.map(part => {
      if (part.endHoldFrames === undefined) return part
      const { endHoldFrames, ...body } = part
      if (!Number.isInteger(endHoldFrames) || endHoldFrames < 0) throw new Error('Part endHoldFrames must be a nonnegative frame count')
      if (!Number.isInteger(part.len) || part.len < 1) throw new Error('A held part needs at least one picture frame')
      return { ...body, len: part.len + endHoldFrames, freezeAt: part.len - 1, exit: 'none', keep: true }
    })
    const cues = parts.map((p) => (typeof p.say === 'string' ? [{ at: 0, say: p.say }] : p.say ?? []))
    const says = cues.flat().map((c) => c.say)
    // A line edited past its cues never stops the render: the beat runs unvoiced, the whole line captioned.
    if (line && says.length && tokens(says.join(' ')).join(' ') !== tokens(line).join(' ')) {
      console.warn(`cues do not cover the line "${line}": ${JSON.stringify(says)}; captioned whole, unvoiced`)
      return { parts: parts.map((p) => ({ ...p, say: undefined })), slices: [] }
    }
    if (!says.length) return { parts, slices: [] }
    const estimate = () => says.map((say) => ({ a: 0, b: tokens(say).length * cue.wordSec, words: [] as Caption[], est: true }))
    let ph: { a: number; b: number; words: Caption[]; est?: boolean }[]
    try {
      ph = words ? phrases(words, says) : estimate()
    } catch (e) {
      console.warn(`${(e as Error).message}; unvoiced`)
      ph = estimate()
    }
    const slices: Slice[] = []
    let start = 0, end = 0, k = 0
    const out = parts.map((p, i) => {
      let len = p.len
      if (cues[i].length) {
        for (const c of cues[i]) {
          const s = ph[k++]
          const from = Math.max(start + c.at + sec(cue.lead), end)
          end = from + sec(s.b - s.a)
          slices.push({ from, ...s, say: c.say, part: i, caption: c.caption })
        }
        const spoken = end - start
        len = Math.max(len, spoken + sec(cue.breath))
        if (p.keep !== true) len = Math.min(len, Math.max(spoken + sec(cue.afterPhrase), typeof p.keep === 'number' ? p.keep : 0))
      }
      start += len - OV
      return { ...p, len }
    })
    return { parts: out, slices }
  }

  return { partsLength, starts, timeline }
}
