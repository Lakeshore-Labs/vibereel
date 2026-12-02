// `vibereel status [video ...]`: where each film is in the pipeline (docs/pipeline.md), read from its handoff files'
// headers in videos/<slug>/. Each stage's file starts with `stage` and `status`; the first stage not approved is where
// work resumes, and a gate whose files are all ready waits for the user.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { parse } from 'yaml'
import { z } from 'zod'
import { projectId } from './load'

const stageNames = ['research', 'script', 'direct', 'frames', 'footage', 'build', 'critique', 'finish'] as const
type StageName = (typeof stageNames)[number]

// draft: the role is working on it, or asks the user something (under `## Questions`). ready: done, waiting for whoever
// approves it. approved: the next stages may build on it. `round` counts build and critique passes; `output` is the
// file a stage delivered (finish: the final MP4).
const headerSchema = z.strictObject({
  stage: z.enum(stageNames),
  status: z.enum(['draft', 'ready', 'approved']),
  round: z.int().min(1).optional(),
  output: z.string().min(1).optional(),
})
type Header = z.infer<typeof headerSchema>

type Stage = { name: StageName, files: string[], role: string, gate?: string }

// Who runs each stage, and the gate whose approval it waits for (docs/pipeline.md, The orchestrator and the gates).
export const stages: Stage[] = [
  { name: 'research', files: ['brief.md', 'facts.md'], role: 'research', gate: 'the brief' },
  { name: 'script', files: ['script.md'], role: 'script', gate: 'the script and storyboard' },
  { name: 'direct', files: ['storyboard.md'], role: 'direct', gate: 'the script and storyboard' },
  { name: 'frames', files: ['frames.md'], role: 'build (style frames)', gate: 'the script and storyboard' },
  { name: 'footage', files: ['footage.md'], role: 'footage' },
  { name: 'build', files: ['build.md'], role: 'build' },
  { name: 'critique', files: ['critique.md'], role: 'critique' },
  { name: 'finish', files: ['finish.md'], role: 'finish', gate: 'spending' },
]
const maxRounds = 3

type FileState = { file: string, header?: Header, questions: boolean, body: string }

function readHandoff(dir: string, file: string, stage: StageName): FileState {
  const full = path.join(dir, file)
  if (!existsSync(full)) return { file, questions: false, body: '' }
  const text = readFileSync(full, 'utf8')
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/u.exec(text)
  if (!match) throw new Error(`${full} has no header: start it with ---, stage: ${stage}, status: draft | ready | approved, ---`)
  const parsed = headerSchema.safeParse(parse(match[1] ?? ''))
  if (!parsed.success) throw new Error(`${full}'s header is not valid: ${parsed.error.issues.map((i) => `${i.path.join('.') || '(top)'}: ${i.message}`).join('; ')}`)
  if (parsed.data.stage !== stage) throw new Error(`${full} says stage: ${parsed.data.stage}; it is the ${stage} stage's file`)
  const body = text.slice(match[0].length)
  return { file, header: parsed.data, questions: /^## Questions[ \t]*\r?\n\s*\S/mu.test(body), body }
}

// The stage's status: its least advanced file's (missing < draft < ready < approved).
const order = ['missing', 'draft', 'ready', 'approved'] as const
const statusOf = (files: FileState[]) => order[Math.min(...files.map((f) => order.indexOf(f.header?.status ?? 'missing')))] ?? 'missing'

// The roles a defect in critique.md can belong to, upstream first: the order the orchestrator sends them fixes in.
const owners = ['script', 'direct', 'footage', 'build'] as const

// The open defects in critique.md's `## Defects` table, counted by the Owner column.
function defectsByOwner(body: string): Map<string, number> {
  const section = /^## Defects[ \t]*\r?\n([\s\S]*?)(?=^## |(?![\s\S]))/mu.exec(body)?.[1] ?? ''
  const counts = new Map<string, number>()
  for (const line of section.split(/\r?\n/u)) {
    const owner = line.split('|')[2]?.trim().replace(/`/gu, '')
    if (owner && (owners as readonly string[]).includes(owner)) counts.set(owner, (counts.get(owner) ?? 0) + 1)
  }
  return new Map(owners.filter((o) => counts.has(o)).map((o) => [o, counts.get(o) ?? 0]))
}

// After a critique with defects: each owner fixes its own, then build runs again, at most `maxRounds` rounds.
function fixes(round: number, critique: string): string {
  if (round >= maxRounds) return `waits for you: critique.md still lists defects after ${maxRounds} rounds`
  const counts = [...defectsByOwner(critique)].map(([owner, n]) => `${owner} ${n}`).join(', ')
  return `send critique.md's defects to their owners${counts ? ` (${counts})` : ''}, then build (round ${round + 1})`
}

// What happens next: a role to start, the orchestrator to check something, or the user to answer or approve.
function nextStep(dir: string, state: Map<StageName, FileState[]>): string {
  const get = (name: StageName) => state.get(name) ?? []
  const round = (name: StageName) => get(name)[0]?.header?.round ?? 0
  for (const stage of stages) {
    const files = get(stage.name)
    const status = statusOf(files)
    const names = files.map((f) => f.file).join(', ')
    if (status === 'missing') return `start ${stage.role}`
    if (status === 'draft') return files.some((f) => f.questions) ? `waits for you: answer the questions in ${names}` : `${stage.role} is working on ${names} (if it stopped, show the user what is left)`
    if (status === 'approved') {
      if (stage.name === 'finish' && !get('finish')[0]?.header?.output) return 'start finish: the user approved spending'
      continue
    }
    // ready
    if (stage.gate) {
      const group = stages.filter((s) => s.gate === stage.gate)
      if (group.every((s) => ['ready', 'approved'].includes(statusOf(get(s.name))))) {
        const waiting = group.flatMap((s) => get(s.name).filter((f) => f.header?.status === 'ready').map((f) => f.file))
        return `waits for you: approve ${waiting.join(', ')} (the gate on ${stage.gate})`
      }
      continue
    }
    if (stage.name === 'footage') return `check ${names} and approve it`
    if (stage.name === 'build') {
      const critique = get('critique')[0]?.header
      if (!critique || (critique.round ?? 0) < round('build')) return `start critique (round ${round('build') || 1})`
      if (critique.status === 'approved') return 'critique passed: approve build.md'
      return fixes(round('build'), get('critique')[0]?.body ?? '')
    }
    if (stage.name === 'critique') return fixes(round('critique'), get('critique')[0]?.body ?? '')
  }
  return `done: ${get('finish')[0]?.header?.output ?? path.join(dir, 'finish.md')}`
}

// decisions.md: `## <stage>: <subject>` entries with `- Options:`, `- Choice:` and `- Why:` lines, appended by the roles.
// A later entry on the same subject revises an earlier one.
const decisionStage = z.enum(['research', 'script', 'direct', 'footage', 'build', 'critique', 'finish'])
type Decision = { stage: string, subject: string, choice: string, revisions: number }

function readDecisions(dir: string): Decision[] {
  const file = path.join(dir, 'decisions.md')
  if (!existsSync(file)) return []
  const latest = new Map<string, Decision>()
  for (const entry of readFileSync(file, 'utf8').split(/^(?=## )/mu).filter((e) => e.startsWith('## '))) {
    const [, stage = '', subject = ''] = /^## ([\w-]+):[ \t]*(.+)$/mu.exec(entry) ?? []
    const heading = entry.split(/\r?\n/u)[0] ?? ''
    if (!decisionStage.safeParse(stage).success || !subject.trim()) throw new Error(`${file}: "${heading}" is not "## <stage>: <subject>" with a stage of ${decisionStage.options.join(', ')}`)
    const choice = /^- Choice:[ \t]*(.+)$/mu.exec(entry)?.[1]?.trim()
    if (!choice) throw new Error(`${file}: "${heading}" has no "- Choice:" line`)
    const key = subject.trim().toLowerCase()
    latest.set(key, { stage, subject: subject.trim(), choice, revisions: (latest.get(key)?.revisions ?? -1) + 1 })
  }
  return [...latest.values()]
}

export function status(argv: string[]) {
  const videos = path.resolve('videos')
  if (!existsSync(path.resolve('vibereel.config.yaml'))) throw new Error('No vibereel.config.yaml here: run vibereel status in the project directory.')
  const names = argv.length ? argv.map((v) => projectId(v, 'video')) : existsSync(videos) ? readdirSync(videos, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort() : []
  let shown = 0
  for (const name of names) {
    const dir = path.join(videos, name)
    if (!existsSync(dir)) throw new Error(`No video at videos/${name}`)
    const state = new Map(stages.map((s) => [s.name, s.files.map((f) => readHandoff(dir, f, s.name))]))
    if (!argv.length && [...state.values()].flat().every((f) => !f.header)) continue
    shown++
    console.log(name)
    for (const stage of stages) {
      const files = state.get(stage.name) ?? []
      const detail = files.map((f) => `${f.file} ${f.header?.status ?? 'missing'}${f.header?.round ? ` (round ${f.header.round})` : ''}${f.questions ? ', with questions' : ''}`).join(', ')
      console.log(`  ${stage.name.padEnd(9)}${detail}`)
    }
    console.log(`  next:    ${nextStep(path.relative(process.cwd(), dir), state)}`)
    const decisions = readDecisions(dir)
    if (decisions.length) console.log('  decisions:')
    for (const d of decisions) console.log(`    ${d.subject}: ${d.choice} (${d.stage}${d.revisions ? `, revised ${d.revisions === 1 ? 'once' : `${d.revisions} times`}` : ''})`)
  }
  if (!shown) console.log('No film in the pipeline yet: make-film starts with research, which writes videos/<slug>/brief.md and facts.md.')
}
