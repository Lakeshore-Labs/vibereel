// The board's data for one film, read from its handoff files in videos/<slug>/ and its stills and renders in out/: the
// brief's statement, sections and tables; each beat's voice-over (narration.yaml), on-screen line and shot
// (script.md), style frames (frames.md), take (the newest footage stills named for it) and cut (the newest review
// stills whose frame is in the beat, by the cut's timeline); where the film stands; and the newest MP4. Read leniently:
// a missing file or section is left out, never an error, since the board shows a film at any stage.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import path from 'node:path'
import { parse } from 'yaml'
import type { Beat, Board, BriefField, BriefTable, Still } from '../board'
import { stages } from './status'

const read = (file: string) => (existsSync(file) ? readFileSync(file, 'utf8') : '')

// The header's fields, and the body after it.
function handoff(text: string): { status?: string; output?: string; body: string } {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/u.exec(text)
  if (!match) return { body: text }
  let header: unknown
  try {
    header = parse(match[1] ?? '')
  } catch {
    header = undefined
  }
  const field = (key: string) => (header && typeof header === 'object' && key in header ? String((header as Record<string, unknown>)[key]) : undefined)
  const [status, output] = [field('status'), field('output')]
  return { ...(status && { status }), ...(output && { output }), body: text.slice(match[0].length) }
}

type Section = { level: number; title: string; text: string }

// Each heading with the text under it, up to the next heading of any level.
function sections(body: string): Section[] {
  const out: Section[] = []
  let fence = false
  for (const line of body.split(/\r?\n/u)) {
    if (/^\s*```/u.test(line)) fence = !fence
    const heading = fence ? null : /^(#{1,6})\s+(.*?)\s*#*\s*$/u.exec(line)
    const last = out.at(-1)
    if (heading) out.push({ level: heading[1]?.length ?? 1, title: heading[2] ?? '', text: '' })
    else if (last) last.text += `${line}\n`
  }
  return out
}

const cells = (line: string) => line.trim().replace(/^\|/u, '').replace(/\|$/u, '').split(/(?<!\\)\|/u).map((c) => c.trim().replace(/\\\|/gu, '|'))

// The markdown tables in a text: header and rows, separator rows left out.
function tables(text: string): { header: string[]; rows: string[][] }[] {
  const out: { header: string[]; rows: string[][] }[] = []
  let current: string[][] | undefined
  for (const line of text.split(/\r?\n/u)) {
    if (!line.trim().startsWith('|')) {
      current = undefined
      continue
    }
    const row = cells(line)
    if (row.every((c) => /^:?-{2,}:?$/u.test(c))) continue
    if (!current) out.push({ header: row, rows: (current = []) })
    else current.push(row)
  }
  return out
}

// Text as a reader sees it: no markdown emphasis or code ticks.
const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)
const plain = (text: string) => text.replace(/\*\*(.+?)\*\*/gu, '$1').replace(/`([^`]+)`/gu, '$1').trim()
// Prose without its tables, as paragraphs of plain text.
const prose = (text: string) => plain(text.split(/\r?\n/u).filter((l) => !l.trim().startsWith('|')).join('\n').replace(/\n{3,}/gu, '\n\n'))

function brief(dir: string): Pick<Board, 'statement' | 'fields' | 'tables'> {
  const all = sections(handoff(read(path.join(dir, 'brief.md'))).body)
  const find = (pattern: RegExp) => all.find((s) => s.level >= 2 && pattern.test(s.title))
  const fields: BriefField[] = []
  const field = (label: string, pattern: RegExp) => {
    const text = prose(find(pattern)?.text ?? '')
    if (text) fields.push({ label, text })
  }
  field('Audience', /^audience\b/iu)
  field('Pitch', /^pitch\b/iu)
  field('The problem', /\bproblem\b/iu)
  field('Why it wins', /\bwins?\b/iu)

  // The one line the film leaves: the statement section's bold line, or its first paragraph.
  const said = find(/statement|line the film/iu)
  const statement = said && (/\*\*(.+?)\*\*/u.exec(said.text)?.[1] ?? prose(said.text).split(/\n\s*\n/u)[0])?.trim()

  const found: BriefTable[] = []
  const table = (label: string, column: RegExp) => {
    const t = all.flatMap((s) => tables(s.text)).find((x) => column.test(x.header[0] ?? ''))
    if (t) found.push({ label, header: t.header.map(plain), rows: t.rows.map((r) => r.map(plain)) })
  }
  table('What they do today, and what it costs', /today|instead/iu)
  table('Feature, benefit, proof', /^feature/iu)
  return { ...(statement && { statement }), fields, tables: found }
}

const beatId = (cell: string) => /^[`*]*([\w][\w.-]*)/u.exec(cell)?.[1]

// The beats in order: narration.yaml's lines, then any the storyboard has that the narration does not.
function narration(dir: string): Map<string, string> {
  try {
    const lines: unknown = parse(read(path.join(dir, 'narration.yaml')))
    return new Map(lines && typeof lines === 'object' ? Object.entries(lines).filter((e): e is [string, string] => typeof e[1] === 'string') : [])
  } catch {
    return new Map()
  }
}

function storyboardBeats(dir: string): string[] {
  const table = tables(handoff(read(path.join(dir, 'storyboard.md'))).body).find((t) => /beat/iu.test(t.header[0] ?? ''))
  return table ? table.rows.flatMap((row) => beatId(row[0] ?? '') ?? []) : []
}

// A Screen line as the shot alone: without its notes to the other roles (how it changed since the last version, whose
// choice it is, which file it comes from), which are about making the film, not what the viewer sees.
const backstage = /\b(?:research|direct|direct's|critique)\b|product moment|\bv\d\b/iu
function shotWords(screen: string): string {
  const sentences = screen.replace(/^(?:kept|changed|new)\b[^.]{0,40}\.\s*/iu, '').split(/(?<=[.!?]["”)]?)\s+(?=[A-Z("“])/u)
  return sentences.map((s) => s.trim()).filter((s) => s && !backstage.test(s)).join(' ').replace(/\s*\((?:brief|script|storyboard)[^)]*\)/giu, '')
}

// script.md's `### <beat> ...` sections: their `On screen:` and `Screen:` lines. A Screen line's opening note on how it
// changed since the last version ("kept.", "changed (VO).") is the pipeline's, not the shot's, and is left out.
function script(dir: string): Map<string, { onScreen?: string; shot?: string }> {
  const out = new Map<string, { onScreen?: string; shot?: string }>()
  for (const s of sections(handoff(read(path.join(dir, 'script.md'))).body)) {
    const id = s.level >= 3 ? beatId(s.title) : undefined
    if (!id || out.has(id)) continue
    const onScreen = /^\s*[-*]\s*On screen:\s*(.+)$/imu.exec(s.text)?.[1]
    const screen = /^\s*[-*]\s*Screen:\s*(.+)$/imu.exec(s.text)?.[1]
    const shot = screen && capital(shotWords(plain(screen)))
    // The line itself: its quoted words when it is quoted ("`Eight storage types` (kept)"), else the whole line.
    const line = onScreen && (/^`([^`]+)`/u.exec(onScreen.trim())?.[1] ?? plain(onScreen))
    if (line || shot) out.set(id, { ...(line && { onScreen: line }), ...(shot && { shot }) })
  }
  return out
}

type File = { file: string; frame?: number; time: number }
const image = /\.(png|jpe?g)$/iu

// The stills in a directory, with the frame their name ends in. Review stills are named by the frame alone.
function stills(dir: string, named = /(?:^|-)(\d+)\.\w+$/u): File[] {
  if (!existsSync(dir)) return []
  return readdirSync(dir).filter((name) => image.test(name) && named.test(name)).map((name) => {
    const file = path.join(dir, name)
    const frame = named.exec(name)?.[1]
    return { file, time: statSync(file).mtimeMs, ...(frame !== undefined && { frame: Number(frame) }) }
  })
}

const byFrame = (a: File, b: File) => (a.frame ?? 0) - (b.frame ?? 0)

// The newest batch of stills: those written within ten minutes of the newest.
function batch(files: File[]): File[] {
  const newest = Math.max(...files.map((f) => f.time))
  return files.filter((f) => newest - f.time < 600_000).sort(byFrame)
}

// The cut's timeline (out/<video>.preview.json): each beat's first frame, and the frame rate.
function timeline(project: string, video: string) {
  try {
    const t = JSON.parse(read(path.join(project, 'out', `${video}.preview.json`)) || '{}') as { fps?: number; segments?: { beat: string; startFrame: number }[] }
    return { fps: t.fps ?? 30, segments: t.segments ?? [] }
  } catch {
    return { fps: 30, segments: [] }
  }
}

// The film's frame count, from the newest review's index.json (its last still is the last frame).
function lastFrame(reviewDir: string): number | undefined {
  try {
    const index = JSON.parse(read(path.join(reviewDir, 'index.json')) || '[]') as { frame: number }[]
    return index.length ? Math.max(...index.map((s) => s.frame)) + 1 : undefined
  } catch {
    return undefined
  }
}

// The step names the user knows, for the pipeline's stages, as they read in a sentence.
const stepNames: Record<string, string> = {
  research: 'the brief', script: 'the script', direct: 'the storyboard', frames: 'the style frames', footage: 'the footage', build: 'the cut', critique: 'the review', finish: 'the final film',
}
const order = ['missing', 'draft', 'ready', 'approved'] as const
type Status = (typeof order)[number]
const listed = (names: string[]) => names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1) ?? ''}`
const sentence = (text: string) => `${text.charAt(0).toUpperCase()}${text.slice(1)}.`

// Where the film stands, as one line from the handoff files' headers. The pipeline runs in order, so the first stage
// not approved is where the film is: the stages before it are approved, and those after it, whatever their headers
// say, wait on it (an approval made before it was reopened no longer holds). The line says what that stage waits for:
// the user's approval at a gate, the user's answers, or the role's work.
function standing(dir: string): { standing: Board['standing']; finish?: string; reopened?: { at: number; name: string } } {
  const header = new Map(stages.flatMap((s) => s.files).map((f) => [f, existsSync(path.join(dir, f)) ? handoff(read(path.join(dir, f))) : undefined]))
  const statusOf = (file: string): Status => {
    const h = header.get(file)
    if (!h) return 'missing'
    return (order as readonly string[]).includes(h.status ?? '') ? (h.status as Status) : 'draft'
  }
  const stageStatus = (s: (typeof stages)[number]) => order[Math.min(...s.files.map((f) => order.indexOf(statusOf(f))))] ?? 'missing'
  const finishFile = header.get('finish.md')
  const finish = finishFile?.status === 'approved' ? finishFile.output : undefined
  const at = stages.findIndex((s) => stageStatus(s) !== 'approved')
  const stage = stages[at]
  if (!stage) return { standing: { line: 'Finished. Every step is approved.', finished: true }, ...(finish && { finish }) }

  const status = stageStatus(stage)
  const before = [...new Set(stages.slice(0, at).map((s) => stepNames[s.name] ?? s.name))]
  const later = stages.slice(at + 1).some((s) => stageStatus(s) !== 'missing')
  const name = stepNames[stage.name] ?? stage.name
  let line: string
  if (status === 'ready' && stage.gate) {
    // The stages of the gate that are done and wait for the user's yes.
    const gate = stages.filter((s) => s.gate === stage.gate)
    const ready = gate.filter((s) => stageStatus(s) === 'ready')
    const done = gate.every((s) => stageStatus(s) !== 'missing' && stageStatus(s) !== 'draft')
    line = !done ? `In progress: ${listed(gate.filter((s) => stageStatus(s) !== 'approved').map((s) => stepNames[s.name] ?? s.name))}.`
      : stage.gate === 'spending' ? 'Waiting on you: approve what the final voice and music cost.'
      : `Waiting on you: approve ${listed(ready.map((s) => stepNames[s.name] ?? s.name))}.`
  } else if (status === 'draft' && stage.files.some((f) => /^## Questions[ \t]*\r?\n\s*\S/mu.test(header.get(f)?.body ?? ''))) {
    line = `Waiting on you: answer the questions in ${name}.`
  } else if (status === 'missing') {
    line = at === 0 ? 'Not started yet.' : `Next: ${name}.`
  } else {
    line = `In progress: ${name}.`
  }
  const detail = before.length ? sentence(`Approved so far: ${listed(before)}`) : undefined
  // When the stage was reopened: its files' last change, for saying a cut made before it is out of date.
  const reopened = later ? { at: Math.max(...stage.files.filter((f) => header.get(f)).map((f) => statSync(path.join(dir, f)).mtimeMs)), name } : undefined
  return { standing: { line, ...(detail && { detail }), finished: false }, ...(reopened && { reopened }) }
}

// Where Remotion Studio serves the film's compositions when the board has not been told otherwise (a snapshot).
const defaultStudio = 'http://localhost:3000'

// The newest MP4 of the film in out/: the final film when finish delivered it and it is the newest.
function newestFilm(project: string, video: string, finish: string | undefined) {
  const out = path.join(project, 'out')
  if (!existsSync(out)) return undefined
  const films = readdirSync(out).filter((n) => n.startsWith(`${video}.`) && n.endsWith('.mp4')).map((n) => ({ file: path.join('out', n), time: statSync(path.join(out, n)).mtimeMs }))
  const newest = films.sort((a, b) => b.time - a.time)[0]
  return newest && { path: newest.file, at: new Date(newest.time).toISOString(), final: path.normalize(finish ?? '') === newest.file }
}

// The board for videos/<video>/ in the project at `project`. `src` turns a file's path (relative to the project) into
// the URL the page loads; `studio` is the Studio the links open.
export function boardData(project: string, video: string, src: (file: string) => string, studio = defaultStudio): Board {
  const dir = path.join(project, 'videos', video)
  const voice = narration(dir)
  const ids = [...voice.keys()]
  for (const id of storyboardBeats(dir)) if (!ids.includes(id)) ids.push(id)
  const lines = script(dir)
  const { fps, segments } = timeline(project, video)
  const reviewDir = path.join(project, 'out', 'review', video)
  const end = lastFrame(reviewDir)

  // Style frames: frames.md's rows, by the beat named first in the row's beat column.
  const framesTable = tables(handoff(read(path.join(dir, 'frames.md'))).body).find((t) => t.header.some((h) => /beat/iu.test(h)))
  const beatCol = framesTable?.header.findIndex((h) => /beat/iu.test(h)) ?? -1
  const styleFrames = (id: string) => (framesTable?.rows ?? []).filter((r) => beatId(r[beatCol] ?? '') === id).flatMap((r) => r.join(' ').match(/out\/[\w./-]+\.(?:png|jpe?g)/giu) ?? [])

  // Review stills: the film's (out/review/<video>/) and each beat's own (beat-<id>/).
  const frameOnly = /^(\d+)\.\w+$/u
  const review = [stills(reviewDir, frameOnly), ...(existsSync(reviewDir) ? readdirSync(reviewDir).filter((d) => d.startsWith('beat-')).map((d) => stills(path.join(reviewDir, d), frameOnly)) : [])].flat()
  const footage = [path.join(project, 'out', 'footage'), ...(existsSync(path.join(project, 'out', 'footage')) ? readdirSync(path.join(project, 'out', 'footage'), { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => path.join(project, 'out', 'footage', d.name)) : [])].flatMap((d) => stills(d))

  const still = (f: File): Still => {
    const rel = path.relative(project, f.file)
    return { src: src(rel), path: rel, ...(f.frame !== undefined && { frame: f.frame }) }
  }

  const beats: Beat[] = ids.map((id) => {
    const i = segments.findIndex((s) => s.beat === id)
    const from = segments[i]?.startFrame
    const to = segments[i + 1]?.startFrame ?? end
    const escaped = id.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&')
    const named = new RegExp(`(^|-)${escaped}-\\d+\\.(png|jpe?g)$`, 'u')
    const takes = footage.filter((f) => named.test(path.basename(f.file)))
    const inBeat = from === undefined ? [] : review.filter((f) => f.frame !== undefined && f.frame >= from && (to === undefined || f.frame < to))
    const styles = styleFrames(id).filter((f) => existsSync(path.join(project, f))).map((f) => ({ file: path.join(project, f), time: 0, frame: Number(/(\d+)\.\w+$/u.exec(f)?.[1]) }))
    const line = lines.get(id)
    const vo = voice.get(id)
    return {
      id,
      ...(from !== undefined && { start: from / fps }),
      ...(from !== undefined && to !== undefined && { end: to / fps }),
      ...(vo && { vo }),
      ...(line?.onScreen && { onScreen: line.onScreen }),
      ...(line?.shot && { shot: line.shot }),
      storyboard: styles.map(still),
      take: takes.length ? batch(takes).map(still) : [],
      cut: inBeat.length ? batch(inBeat).map(still) : [],
      studio: `${studio}/${video}-beat-${id}`,
    }
  })

  const where = standing(dir)
  // The final film only while every step stays approved: a change upstream makes it the current cut again.
  const film = newestFilm(project, video, where.standing.finished ? where.finish : undefined)
  const outdated = Boolean(film && where.reopened && Date.parse(film.at) < where.reopened.at)
  const feedback = read(path.join(dir, 'feedback.md'))
  const entries = [...feedback.matchAll(/^## (\d+)\./gmu)].map((m) => Number(m[1]))
  return {
    video,
    fps,
    ...brief(dir),
    beats,
    studio: `${studio}/${video}`,
    standing: outdated ? { ...where.standing, detail: [where.standing.detail, `The last rendered cut was made before ${where.reopened?.name ?? 'this step'} changed.`].filter(Boolean).join(' ') } : where.standing,
    ...(film && { film: { ...film, src: src(film.path) } }),
    // The render the beats' times are from (the timeline is written with it), for a beat that cannot play live.
    ...(existsSync(path.join(project, 'out', `${video}.preview.mp4`)) && { preview: src(path.join('out', `${video}.preview.mp4`)) }),
    open: [...feedback.matchAll(/^- Status:\s*open\b/gmu)].length,
    next: Math.max(0, ...entries) + 1,
  }
}
