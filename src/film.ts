import { getStaticFiles, staticFile } from 'remotion'
import type { Part } from './timeline'
import { captureFiles, takeFiles, ttsFiles, type Failed, type Recorded, type Take, type Takes, type Word } from './artifacts'

export type BeatProps = { beat: Beat; recs: Recs; recorded?: Recorded | undefined }

export type Beat = { id: string; title: string; line: string; variant?: string; variants: Record<string, string>; sources: string[]; parts: (props: BeatProps) => Part[] }

export const beat = (id: string, title: string, line: string, parts: Beat['parts'], sources = [id], variants: Record<string, string> = {}): Beat =>
  ({ id, title, line: line.trim(), sources, parts, variants: Object.fromEntries(Object.entries(variants).map(([k, v]) => [k, v.trim()])) })

export type Recs = Record<string, Recorded>
// Both the beat start and its ordered part starts are absolute frames of the composition; line is what the beat says.
export type Segment = { beat: string; variant?: string; line: string; startFrame: number; parts: number[] }
// voices: each beat's voice-over words when a take says the line it plays now, and audio: that take's file
// (tts/<hash8>.mp3); music: each beat's cue, public/<id>/music.mp3,
// when music.json says it fits the beat.
export type Props = { version: string; recs: Recs; voices: (Word[] | null)[]; audio?: (string | null)[]; music: (string | null)[]; segments?: Segment[] }

// Whether the public dir has a file: the Studio and a render list it; a Player, which cannot, passes its own.
type Has = (file: string) => boolean
const studio: Has = (file) => getStaticFiles().some((f) => f.name === file)

// `video`: the video's directory name (videos/<video>/), whose current takes tts/<video>/takes.json names.
export type FilmConfig = {
  video: string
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
type Music = { seconds: number }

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
    if (!line) throw new Error(`beat "${id}" has no line "${variant}" (narration key ${id}.${variant})`)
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

  const tts = ttsFiles(config.video)

  // Every file is one the tools wrote, parsed with its schema when it was written (src/node), so it is read as its
  // type: a Player bundles no zod. `has` and `read` stand in for the public dir in a Player or a test.
  async function metadata(props: Props, has: Has = studio, read: (file: string) => Promise<unknown> = readAsset) {
    const load = async <T>(file: string): Promise<T | null> => has(file) ? await read(file) as T : null
    const list = lists[props.version]
    if (!list) throw new Error(`no version "${props.version}"`)
    const recs: Recs = {}
    await Promise.all([...new Set(list.flatMap(b => b.sources))].map(async id => {
      const paths = captureFiles(id)
      const failed = await load<Failed>(paths.failed)
      if (failed) throw new Error(failed.message || `Recording "${id}" failed. Record it again.`)
      const recording = await load<Recorded>(paths.events)
      if (recording) recs[id] = recording
    }))
    // Each beat plays the take tts/<video>/takes.json names for its narration key (its id, or `<id>.<variant>`): the
    // take of the current narration and voice config, written by `vibereel voice`. One that says another line (the
    // narration changed since) is not played.
    const current = await load<Takes>(tts.takes) ?? {}
    const scenes = await Promise.all(list.map(async b => {
      const name = current[b.variant ? `${b.id}.${b.variant}` : b.id]
      const files = name === undefined ? undefined : takeFiles(name)
      const made = files && has(files.audio) ? await load<Take>(files.take) : null
      const take = files && made?.text.trim() === b.line ? { audio: files.audio, words: made.words } : undefined
      const { len, partStarts } = 'measure' in config ? config.measure(b, take?.words ?? null, recs) : { len: config.length(b, take?.words ?? null, recs), partStarts: [] }
      return { b, take, len, partStarts }
    }))
    let nextStart = 0
    const segments: Segment[] = scenes.map(({ b, len, partStarts }) => {
      const startFrame = nextStart
      nextStart += len - overlap
      return { beat: b.id, ...(b.variant && { variant: b.variant }), line: b.line, startFrame, parts: partStarts.map(at => startFrame + at) }
    })
    const music = await Promise.all(scenes.map(async ({ b, len }) => {
      const file = `${b.id}/music.mp3`
      if (!has(file)) return null
      const made = await load<Music>(`${b.id}/music.json`)
      return made && Math.abs(made.seconds - len / fps) <= musicTail ? file : null
    }))
    return { durationInFrames: nextStart + overlap, props: { ...props, recs, voices: scenes.map((s) => s.take?.words ?? null), audio: scenes.map((s) => s.take?.audio ?? null), music, segments } }
  }
  return { lists, pick, metadata }
}
