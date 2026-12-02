import type { ReactNode } from 'react'
import type { Word } from './artifacts'
import type { Caption } from '@remotion/captions'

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
// A part as laid out: a held end is folded into its length and frozen from `freezeAt`.
export type ResolvedPart<P extends Part = Part> = Omit<P, 'endHoldFrames'> & { freezeAt?: number }

export function captionIntervals(cues: CaptionCue[], len: number) {
  return cues.flatMap(({ at, line }, i) => {
    const prev = cues[i - 1]
    if (!Number.isInteger(at) || (prev && at < prev.at)) {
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
export type Slice = { from: number; a: number; b: number; words: Caption[]; say: string; part: number; est?: boolean | undefined; caption?: false | undefined }

// Words for numbers, so a line written "99" matches a voice heard as "ninety-nine" and the other way round.
const ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve',
  'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen']
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety']
const SCALES: [number, string][] = [[1e12, 'trillion'], [1e9, 'billion'], [1e6, 'million'], [1e3, 'thousand'], [100, 'hundred']]
const spell = (n: number): string => {
  if (n < 20) return ONES[n] ?? ''
  if (n < 100) return `${TENS[Math.floor(n / 10)] ?? ''}${n % 10 ? ` ${ONES[n % 10] ?? ''}` : ''}`
  for (const [size, name] of SCALES) {
    if (n >= size) return `${spell(Math.floor(n / size))} ${name}${n % size ? ' ' + spell(n % size) : ''}`
  }
  return String(n)
}
const ORDINAL: Record<string, string> = { one: 'first', two: 'second', three: 'third', five: 'fifth', eight: 'eighth', nine: 'ninth', twelve: 'twelfth' }
const ordinal = (words: string) => words.replace(/(\w+)$/, (w) => ORDINAL[w] ?? (w.endsWith('y') ? w.slice(0, -1) + 'ieth' : w + 'th'))
const numbers = (s: string) => s
  .replace(/(\d),(?=\d{3}\b)/g, '$1')
  .replace(/(\d+)(st|nd|rd|th)\b/gi, (_, d: string) => ` ${ordinal(spell(Number(d)))} `)
  .replace(/(\d+)\.(\d+)/g, (_, i: string, f: string) => ` ${spell(Number(i))} point ${Array.from(f, (d) => ONES[Number(d)]).join(' ')} `)
  .replace(/\d+/g, (d) => d.length > 13 ? d : ` ${spell(Number(d))} `)
  .replace(/%/g, ' percent ').replace(/&/g, ' and ')
// A phrase as comparable words: case, punctuation, apostrophes and how numbers are written aside.
export const tokens = (s: string) =>
  numbers(s.toLowerCase()).replace(/['’]/g, '').replace(/[^a-z0-9]+/g, ' ').trim().split(' ').filter(Boolean)

type Timing = {
  fps: number
  overlap: number
  cue: { lead: number; pad: number; breath: number; afterPhrase: number; wordSec: number }
}

const cuesOf = (say: Part['say']): Cue[] => (typeof say === 'string' ? [{ at: 0, say }] : say ?? [])

export function createTimeline({ fps, overlap: OV, cue }: Timing) {
  const sec = (seconds: number) => Math.round(seconds * fps)
  const partsLength = (parts: { len: number }[]) => parts.reduce((n, x) => n + x.len, 0) - (parts.length - 1) * OV
  // Each part with its start frame `at`, every part overlapping the one before by OV.
  const place = <P extends { len: number }>(parts: P[]) => {
    let nextStart = 0
    return parts.map((part) => {
      const at = nextStart
      nextStart += part.len - OV
      return { ...part, at }
    })
  }

  // Each phrase's words in the transcript, in order, matched by their letters (case, punctuation, numbers and how
  // words are split aside: "sign-in" heard as one word, "99" heard as "ninety-nine"). A phrase the voice-over does
  // not say, word for word, fails the render: it names the beat and the phrase rather than dropping the audio.
  const letters = (s: string) => tokens(s).join('')
  const phrases = <C extends { say: string }>(words: Word[], cues: C[], beat: string) => {
    const ws = words.filter((w) => w.type === 'word')
    let k = 0
    const found = cues.map((c) => {
      const want = letters(c.say)
      const got: Word[] = []
      const heard = () => letters(got.map((w) => w.text).join(' '))
      for (let w = ws[k]; heard().length < want.length && w; w = ws[++k]) got.push(w)
      const [first] = got
      const last = got.at(-1)
      if (heard() !== want || !first || !last) {
        const where = got.length ? `heard "${got.map((w) => w.text).join(' ')}"` : 'the voice-over ran out of words'
        throw new Error(`${beat}: the say phrase "${c.say}" is not in the voice-over (${where}). Split the line's say phrases at word boundaries, or re-voice the beat.`)
      }
      return { c, got, first, last }
    })
    return found.map(({ c, got, first, last }, i) => {
      const prev = found[i - 1]
      const next = found[i + 1]
      const a = Math.max(0, first.start - cue.pad, prev ? prev.last.end : 0)
      const b = Math.min(last.end + cue.pad, next ? next.first.start : Infinity)
      // The phrase's own closing mark, where the transcript dropped it.
      const mark = /[.,!?;:]$/.test(last.text) ? '' : /[.,!?;:]$/.exec(c.say)?.[0] ?? ''
      const caps = got.map((w, j) => ({ text: (j ? ' ' : '') + w.text + (j === got.length - 1 ? mark : ''), startMs: (w.start - a) * 1000, endMs: (w.end - a) * 1000, timestampMs: ((w.start + w.end) / 2 - a) * 1000, confidence: null }))
      return { ...c, a, b, words: caps }
    })
  }

  // The beat as voiced (or, unvoiced, as its phrases would be spoken at cue.wordSec a word): each phrase plays when
  // its cue comes (never over the last); a part with a phrase holds it plus a breath and ends `afterPhrase` after its
  // last one, unless it `keep`s (true: as designed; a number: at least that many frames, where footage finishes an action).
  // A part the line holds past its `len` holds its last frame.
  // `beat` names the beat in errors.
  const timeline = <P extends Part>(input: P[], line: string, words?: Word[] | null, beat = 'beat'): { parts: ResolvedPart<P>[]; slices: Slice[] } => {
    const parts = input.map((part): ResolvedPart<P> => {
      if (part.endHoldFrames === undefined) return part
      const { endHoldFrames, ...body } = part
      if (!Number.isInteger(endHoldFrames) || endHoldFrames < 0) throw new Error('Part endHoldFrames must be a nonnegative frame count')
      if (!Number.isInteger(part.len) || part.len < 1) throw new Error('A held part needs at least one picture frame')
      return { ...body, len: part.len + endHoldFrames, freezeAt: part.len - 1, exit: 'none', keep: true }
    })
    // Every cue, with the part it is said over.
    const cues = parts.flatMap((p, part) => cuesOf(p.say).map((c) => ({ ...c, part })))
    const says = cues.map((c) => c.say)
    // The say phrases must be the line, in order: a phrase the line does not have is named, never skipped.
    if (line && says.length) {
      const want = tokens(line).join(' ')
      let covered = ''
      for (const say of says) {
        const next = [covered, ...tokens(say)].filter(Boolean).join(' ')
        if (!(want === next || want.startsWith(next + ' '))) {
          throw new Error(`${beat}: the say phrase "${say}" does not continue the line "${line}"${covered ? ` after "${covered}"` : ''}. Make the say phrases cover the line in order.`)
        }
        covered = next
      }
      if (covered !== want) throw new Error(`${beat}: the say phrases stop at "${covered}" and miss the rest of the line "${line}".`)
    }
    if (!says.length) return { parts, slices: [] }
    const ph: (Cue & { part: number; a: number; b: number; words: Caption[]; est?: boolean })[] = words
      ? phrases(words, cues, beat)
      : cues.map((c) => ({ ...c, a: 0, b: tokens(c.say).length * cue.wordSec, words: [], est: true }))
    const slices: Slice[] = []
    let start = 0, end = 0
    const out = parts.map((p, i): ResolvedPart<P> => {
      let len = p.len
      const mine = ph.filter((s) => s.part === i)
      if (mine.length) {
        for (const { at, say, caption, a, b, words: caps, est } of mine) {
          const from = Math.max(start + at + sec(cue.lead), end)
          end = from + sec(b - a)
          slices.push({ from, a, b, words: caps, ...(est && { est }), say, part: i, caption })
        }
        const spoken = end - start
        len = Math.max(len, spoken + sec(cue.breath))
        if (p.keep !== true) len = Math.min(len, Math.max(spoken + sec(cue.afterPhrase), typeof p.keep === 'number' ? p.keep : 0))
      }
      start += len - OV
      // A line longer than the part holds the part's last frame: a component runs its own length (a snapcn
      // component's natural length) and is never run past it, where it was not designed to be seen.
      return len > p.len && p.freezeAt === undefined ? { ...p, len, freezeAt: p.len - 1 } : { ...p, len }
    })
    return { parts: out, slices }
  }

  // The [from, to] frames, relative to the beat, in which each narrated word is spoken (voiced slices only).
  const wordSpans = (slices: Slice[]): [number, number][] => slices.filter((s) => !s.est).flatMap((s) =>
    s.words.map((w): [number, number] => [s.from + (w.startMs / 1000) * fps, s.from + (w.endMs / 1000) * fps]))

  return { partsLength, place, timeline, wordSpans }
}
