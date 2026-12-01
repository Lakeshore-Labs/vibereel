import { getStaticFiles, staticFile } from 'remotion'
import { z } from 'zod'
import type { Part } from './timeline'
import { captureFiles, failedSchema, recordedSchema, takeFilePattern, takeSchema, transcriptSchema, voiceMetaSchema, type RecordedFile, type TranscriptWord } from './artifacts'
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
// voices: each beat's voice-over words when a take says the line it plays now, and audio: that take's file (a
// project's tts/<key>-<hash8>.mp3, or an older film's <id>/vo.mp3); music: each beat's cue, public/<id>/music.mp3,
// when music.json says it fits the beat.
export type Props = { version: string; recs: Recs; voices: (Word[] | null)[]; audio?: (string | null)[]; music: (string | null)[]; segments?: Segment[] }

// Whether the public dir has a file, and every file in it: the Studio and a render list them; a Player, which
// cannot, passes its own.
export type Has = (file: string) => boolean
const staticNames = () => getStaticFiles().map((f) => f.name)
const studio: Has = (file) => staticNames().includes(file)

// A recording's files: a project's captures/<id>/ (raw.mp4), else an older film's <id>/ (footage.mp4).
export const recordingFiles = (id: string, has: Has = studio) => {
  const project = captureFiles(id)
  return has(project.events) || has(project.failed) ? project : { video: `${id}/footage.mp4`, events: `${id}/events.json`, failed: `${id}/failed.json` }
}
// The narration key of a beat as played: its id, or `<id>.<variant>`.
export const narrationKey = (b: Pick<Beat, 'id' | 'variant'>) => (b.variant ? `${b.id}.${b.variant}` : b.id)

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

  // A project's take of the beat's line: of tts/<key>-<hash8>.json saying it, a paid take before a draft, then the newest.
  const projectTake = async (b: Beat, files: string[], read: (file: string) => Promise<unknown>) => {
    const key = narrationKey(b)
    const takes = await Promise.all(files.filter((f) => takeFilePattern.exec(f)?.groups?.key === key)
      .map(async (f) => ({ audio: f.replace(/\.json$/u, '.mp3'), take: takeSchema.parse(await read(f)) })))
    const [best] = takes.filter((t) => t.take.text.trim() === b.line && files.includes(t.audio))
      .sort((x, y) => Number(x.take.provider === 'say') - Number(y.take.provider === 'say') || y.take.made.localeCompare(x.take.made))
    return best && { audio: best.audio, words: best.take.words }
  }

  // Every file is parsed with its schema; `has`, `read` and `files` stand in for the public dir in a Player or a test.
  async function metadata(props: Props, has: Has = studio, read: (file: string) => Promise<unknown> = readAsset, files: () => string[] = staticNames) {
    const load = async <S extends z.ZodType>(schema: S, file: string): Promise<z.output<S> | null> => has(file) ? schema.parse(await read(file)) : null
    const list = lists[props.version]
    if (!list) throw new Error(`no version "${props.version}"`)
    const recs: Recs = {}
    await Promise.all([...new Set(list.flatMap(b => b.sources))].map(async id => {
      const paths = recordingFiles(id, has)
      const failed = await load(failedSchema, paths.failed)
      if (failed) throw new Error(failed.message || `Recording "${id}" failed. Record it again.`)
      const recording = await load(recordedSchema, paths.events)
      if (recording) recs[id] = recording
    }))
    const listed = files()
    const scenes = await Promise.all(list.map(async b => {
      const older = voiceFiles(b.id, b.variant)
      const made = has(older.audio) ? await load(voiceMetaSchema, older.metadata) : null
      const words = made && !made.rejected && made.text?.trim() === b.line ? (await load(transcriptSchema, older.transcript))?.words ?? null : null
      const take = words ? { audio: older.audio, words } : await projectTake(b, listed, read)
      const { len, partStarts } = 'measure' in config ? config.measure(b, take?.words ?? null, recs) : { len: config.length(b, take?.words ?? null, recs), partStarts: [] }
      return { b, take, len, partStarts }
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
    return { durationInFrames: nextStart + overlap, props: { ...props, recs, voices: scenes.map((s) => s.take?.words ?? null), audio: scenes.map((s) => s.take?.audio ?? null), music, segments } }
  }
  return { lists, pick, metadata }
}
