import { getStaticFiles, staticFile } from 'remotion'
import { z } from 'zod'
import type { Part } from './timeline'
import { failedSchema, recordedSchema, transcriptSchema, voiceMetaSchema, type RecordedFile, type TranscriptWord } from './artifacts'
import { voiceFiles } from './voice-files.mjs'

// events.json, as recordedSchema (src/artifacts.ts) parses it.
export type Recorded = RecordedFile
// A word of a voice-over, as public/<beat>/transcript.json gives it (seconds into vo.mp3).
export type Word = TranscriptWord
export type BeatProps = { beat: Beat; recs: Record<string, Recorded>; recorded?: Recorded | undefined }

export type Beat = { id: string; title: string; line: string; variant?: string; variants: Record<string, string>; sources: string[]; parts: (props: BeatProps) => Part[] }

export const beat = (id: string, title: string, line: string, parts: Beat['parts'], sources = [id], variants: Record<string, string> = {}): Beat =>
  ({ id, title, line: line.trim(), sources, parts, variants: Object.fromEntries(Object.entries(variants).map(([k, v]) => [k, v.trim()])) })

export type Recs = Record<string, Recorded>
// Both the beat start and its ordered part starts are absolute frames of the composition.
export type Segment = { beat: string; variant?: string; startFrame: number; parts: number[] }
// voices: each beat's voice-over words (public/<id>/transcript.json) when public/<id>/vo.mp3 speaks the line it
// plays now (vo.json `text`); music: each beat's cue, public/<id>/music.mp3, when music.json says it fits the beat.
export type Props = { version: string; recs: Recs; voices: (Word[] | null)[]; music: (string | null)[]; segments?: Segment[] }

// Whether public/ has a file: the Studio lists them; a Player, which cannot, passes its own `has`.
export type Has = (file: string) => boolean
const studio: Has = (file) => getStaticFiles().some((f) => f.name === file)

export type FilmConfig = {
  beats: Record<string, Beat>
  versions: Record<string, string[]>
  fps: number
  overlap: number
  musicTail: number
  length: (beat: Beat, words?: Word[] | null, recs?: Recs) => number
}

export async function readAsset(file: string): Promise<unknown> {
  const response = await fetch(staticFile(file))
  if (!response.ok) throw new Error(`Failed to read ${file}: HTTP ${response.status}`)
  const data: unknown = await response.json()
  return data
}

// music.json: how long the beat's cue is.
const musicSchema = z.object({ seconds: z.number() })

type MeasuredFilmConfig = Omit<FilmConfig, 'length'> & {
  measure: (beat: Beat, words: Word[] | null, recs: Recs) => { len: number; partStarts: number[] }
}

export function createFilm(config: FilmConfig | MeasuredFilmConfig) {
  const { beats, versions, fps, overlap, musicTail } = config
  // A version's entry, `<id>` or `<id>:<variant>`, as the beat it plays; an unknown id throws.
  const pick = (entry: string): Beat => {
    const [id = '', variant] = entry.split(':')
    const b = beats[id]
    if (!b) throw new Error(`no beat "${id}"`)
    if (!variant) return b
    const line = b.variants[variant]
    if (!line) throw new Error(`beat "${id}" has no line "${variant}" (beats/${id}/vo.${variant}.txt)`)
    return { ...b, line, variant }
  }

  // A version is an audience's list of beats; each beat also renders alone, as `beat-<id>`, and with each of its
  // line variants, as `beat-<id>-<variant>`.
  const lists: Record<string, Beat[]> = {
    ...Object.fromEntries(Object.entries(versions).map(([name, ids]): [string, Beat[]] => [name, ids.map(pick)])),
    ...Object.fromEntries(Object.values(beats).flatMap((b): [string, Beat[]][] => [
      [`beat-${b.id}`, [b]],
      ...Object.keys(b.variants).map((v): [string, Beat[]] => [`beat-${b.id}-${v}`, [pick(`${b.id}:${v}`)]]),
    ])),
  }

  // Every file is parsed with its schema; `has` and `read` stand in for the Studio's public/ in a Player or a test.
  async function metadata(props: Props, has: Has = studio, read: (file: string) => Promise<unknown> = readAsset) {
    const load = async <S extends z.ZodType>(schema: S, file: string): Promise<z.output<S> | null> => has(file) ? schema.parse(await read(file)) : null
    const list = lists[props.version]
    if (!list) throw new Error(`no version "${props.version}"`)
    const recs: Recs = {}
    await Promise.all([...new Set(list.flatMap(b => b.sources))].map(async id => {
      const failed = await load(failedSchema, `${id}/failed.json`)
      if (failed) throw new Error(failed.message || `Recording "${id}" failed. Run video-vibe record . ${id} again.`)
      const recording = await load(recordedSchema, `${id}/events.json`)
      if (recording) recs[id] = recording
    }))
    const scenes = await Promise.all(list.map(async b => {
      const files = voiceFiles(b.id, b.variant)
      const made = has(files.audio) ? await load(voiceMetaSchema, files.metadata) : null
      const words = made && !made.rejected && made.text?.trim() === b.line ? (await load(transcriptSchema, files.transcript))?.words ?? null : null
      const { len, partStarts } = 'measure' in config ? config.measure(b, words, recs) : { len: config.length(b, words, recs), partStarts: [] }
      return { b, words, len, partStarts }
    }))
    let nextStart = 0
    const segments: Segment[] = scenes.map(({ b, len, partStarts }) => {
      const startFrame = nextStart
      nextStart += len - overlap
      return { beat: b.id, ...(b.variant && { variant: b.variant }), startFrame, parts: partStarts.map(at => startFrame + at) }
    })
    const music = await Promise.all(scenes.map(async ({ b, len }) => {
      const file = `${b.id}/music.mp3`
      if (!has(file)) return null
      const made = await load(musicSchema, `${b.id}/music.json`)
      return made && Math.abs(made.seconds - len / fps) <= musicTail ? file : null
    }))
    return { durationInFrames: nextStart + overlap, props: { ...props, recs, voices: scenes.map((s) => s.words), music, segments } }
  }
  return { lists, pick, metadata }
}
