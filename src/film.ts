import { getStaticFiles, staticFile } from 'remotion'
import type { Part } from './timeline'
import { voiceFiles } from './voice-files.mjs'

export type Recorded = { duration: number; size: { width: number; height: number }; events: { t: number; name: string; x?: number; y?: number }[] }
// A word of a voice-over, as public/<beat>/transcript.json gives it (seconds into vo.mp3).
export type Word = { text: string; start: number; end: number; type: string }
export type BeatProps = { beat: Beat; recs: Record<string, Recorded>; recorded?: Recorded }

export type Beat = { id: string; title: string; line: string; variant?: string; variants: Record<string, string>; sources: string[]; parts: (props: BeatProps) => Part[] }

export const beat = (id: string, title: string, line: string, parts: Beat['parts'], sources = [id], variants: Record<string, string> = {}): Beat =>
  ({ id, title, line: line.trim(), sources, parts, variants: Object.fromEntries(Object.entries(variants).map(([k, v]) => [k, v.trim()])) })

export type Recs = Record<string, Recorded>
// voices: each beat's voice-over words (public/<id>/transcript.json) when public/<id>/vo.mp3 speaks the line it
// plays now (vo.json `text`); music: each beat's cue, public/<id>/music.mp3, when music.json says it fits the beat.
export type Props = { version: string; recs: Recs; voices: (Word[] | null)[]; music: (string | null)[] }

// Whether public/ has a file: the Studio lists them; a Player, which cannot, passes its own `has`.
export type Has = (file: string) => boolean
export const studio: Has = (file) => getStaticFiles().some((f) => f.name === file)

export type FilmConfig = {
  beats: Record<string, Beat>
  versions: Record<string, string[]>
  fps: number
  overlap: number
  musicTail: number
  length: (beat: Beat, words?: Word[] | null, recs?: Recs) => number
}

export async function readAsset<T>(file: string): Promise<T> {
  const response = await fetch(staticFile(file))
  if (!response.ok) throw new Error(`Failed to read ${file}: HTTP ${response.status}`)
  return response.json()
}

export function createFilm({ beats, versions, fps, overlap, musicTail, length }: FilmConfig) {
  // A version's entry, `<id>` or `<id>:<variant>`, as the beat it plays; an unknown id throws.
  const pick = (entry: string): Beat => {
    const [id, variant] = entry.split(':')
    const b = (beats as Record<string, Beat>)[id]
    if (!b) throw new Error(`no beat "${id}"`)
    if (!variant) return b
    if (!b.variants[variant]) throw new Error(`beat "${id}" has no line "${variant}" (beats/${id}/vo.${variant}.txt)`)
    return { ...b, line: b.variants[variant], variant }
  }

  // A version is an audience's list of beats; each beat also renders alone, as `beat-<id>`, and with each of its
  // line variants, as `beat-<id>-<variant>`.
  const lists: Record<string, Beat[]> = {
    ...Object.fromEntries(Object.entries(versions).map(([name, ids]) => [name, ids.map(pick)])),
    ...Object.fromEntries(Object.values(beats).flatMap((b: Beat) => [
      [`beat-${b.id}`, [b]],
      ...Object.keys(b.variants).map((v) => [`beat-${b.id}-${v}`, [pick(`${b.id}:${v}`)]]),
    ])),
  }

  async function metadata(props: Props, has: Has = studio, read = readAsset) {
    const load = async <T>(file: string) => has(file) ? read<T>(file) : null
    const list = lists[props.version]
    const ids = [...new Set(list.flatMap(b => b.sources))]
    const recs: Recs = {}
    await Promise.all(ids.map(async id => {
      const recording = await load<Recorded>(`${id}/events.json`)
      if (recording) recs[id] = recording
    }))
    const voices = await Promise.all(list.map(async b => {
      const files = voiceFiles(b.id, b.variant)
      if (!has(files.audio)) return null
      const made = await load<{text?: string; rejected?: boolean}>(files.metadata)
      if (made?.rejected || made?.text?.trim() !== b.line) return null
      return (await load<{words: Word[]}>(files.transcript))?.words ?? null
    }))
    const lens = list.map((b, i) => length(b, voices[i], recs))
    const music = await Promise.all(list.map(async (b, i) => {
      const file = `${b.id}/music.mp3`
      if (!has(file)) return null
      const made = await load<{seconds: number}>(`${b.id}/music.json`)
      return made && Math.abs(made.seconds - lens[i] / fps) <= musicTail ? file : null
    }))
    const durationInFrames = lens.reduce((n, l) => n + l, 0) - (list.length - 1) * overlap
    return { durationInFrames, props: { ...props, recs, voices, music } }
  }
  return { lists, pick, metadata }
}
