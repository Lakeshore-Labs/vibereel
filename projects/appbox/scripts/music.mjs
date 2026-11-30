// node scripts/music.mjs [beat ...] [--dry]: one instrumental cue per beat from Eleven Music (default: every beat with a
// composition `beat-<id>`), the beat's length as Remotion has it now plus `sound.tail` (src/theme.ts) so neighbouring
// cues crossfade. Every cue is brand.json `music` (one tempo, one key) shaped by its beat's act. Writes
// public/<id>/music.mp3 and public/<id>/music.json (what made it); a beat whose request is unchanged is skipped, so only
// changed beats spend. A variant (`ask:standalone`) plays its beat's cue. --dry prints the plan and spends nothing.
// About 900 credits a minute.
import { execSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'

const root = path.resolve(import.meta.dirname, '..')
const args = process.argv.slice(2)
const dry = args.includes('--dry')
const asked = args.filter((a) => a !== '--dry')
const RATE = 900 // credits a minute

// The brand's music style (brand.json `music`), shaped per act. An act starts at its beat; a beat joins the act of the
// beat before it in the first version that lists it, and a beat in no version joins the first act.
const { music } = JSON.parse(readFileSync(path.join(root, 'brand.json'), 'utf8'))
const style = [...music.style, `${music.bpm} bpm`, `in ${music.key}`]
const acts = {
  intro: ['Platform', 'spacious', 'gentle piano motif', 'pulse settling in', 'calm and confident'],
  problem: ['The problem', 'sparse', 'muted', 'piano alone with a ticking pulse', 'slightly tense'],
  ask: ['Building', 'lifting', 'synth bass returns', 'glitch percussion builds', 'hopeful'],
  people: ['Running safely', 'fullest section', 'steady confident drive', 'warm layered synths'],
  close: ['Close', 'resolve', 'big warm piano chord', 'percussion stops', 'final hit then ring out'],
}
const negative = ['vocals', 'lyrics', 'choir', 'dubstep drops', 'aggressive distortion', 'lo-fi hiss', 'cheesy corporate ukulele']

const versions = readFileSync(path.join(root, 'src/versions.ts'), 'utf8')
const actOf = {}
for (const [, list] of versions.matchAll(/^\s*\w+:\s*\[([^\]]+)\]/gm)) {
  let act = 'intro'
  for (const id of list.split(',').map((s) => s.trim().replace(/['"]/g, '').split(':')[0]).filter(Boolean)) {
    act = acts[id] ? id : (actOf[id] ?? act)
    actOf[id] ??= act
  }
}
const tail = Number(readFileSync(path.join(root, 'src/theme.ts'), 'utf8').match(/export const sound = \{[^}]*tail: ([\d.]+)/)?.[1])
if (!tail) throw new Error('no sound.tail in src/theme.ts')

const list = execSync('npx remotion compositions 2>&1', { cwd: root, encoding: 'utf8' })
const frames = Object.fromEntries([...list.matchAll(/^(\S+)\s+(\d+)\s+\d+x\d+\s+(\d+)/gm)].map((m) => [m[1], Number(m[3]) / Number(m[2])]))
const all = readdirSync(path.join(root, 'beats')).filter((id) => frames[`beat-${id}`])
for (const id of asked) if (!frames[`beat-${id}`]) throw new Error(`no composition beat-${id}`)

const plans = (asked.length ? asked : all).map((id) => {
  const seconds = frames[`beat-${id}`]
  const [name, ...arc] = acts[actOf[id] ?? 'intro']
  const duration_ms = Math.max(3000, Math.round((seconds + tail) * 1000)) // Eleven Music: 3–120s a section
  if (duration_ms > 120000) throw new Error(`${id}: ${duration_ms}ms is over 120s`)
  const chunks = [{ text: `[${name}]`, duration_ms, positive_styles: [...style, ...arc], negative_styles: negative, context_adherence: 'high' }]
  const body = { model_id: 'music_v2_5', composition_plan: { chunks }, store_for_inpainting: true }
  const made = createHash('sha256').update(JSON.stringify({ id, body })).digest('hex').slice(0, 16)
  const meta = path.join(root, 'public', id, 'music.json')
  const fresh = existsSync(meta) && JSON.parse(readFileSync(meta, 'utf8')).made === made
  return { id, name, seconds, duration_ms, body, made, fresh }
})

let credits = 0
for (const p of plans) {
  const c = p.fresh ? 0 : Math.round((p.duration_ms / 60000) * RATE)
  credits += c
  console.log(`${p.id.padEnd(18)} ${p.name.padEnd(15)} ${(p.duration_ms / 1000).toFixed(2).padStart(6)}s  ${p.fresh ? 'unchanged' : `~${c} credits`}`)
}
console.log(`${plans.filter((p) => !p.fresh).length} to make, ~${credits} credits`)
if (dry) process.exit(0)

const key = process.env.ELEVENLABS_API_KEY
if (!key) throw new Error('Set ELEVENLABS_API_KEY to generate music')
for (const p of plans.filter((p) => !p.fresh)) {
  const r = await fetch('https://api.elevenlabs.io/v1/music?output_format=mp3_48000_192', { method: 'POST', headers: { 'xi-api-key': key, 'content-type': 'application/json' }, body: JSON.stringify(p.body) })
  if (!r.ok) throw new Error(`${p.id}: Eleven Music ${r.status}: ${await r.text()}`)
  const out = path.join(root, 'public', p.id)
  mkdirSync(out, { recursive: true })
  writeFileSync(path.join(out, 'music.mp3'), Buffer.from(await r.arrayBuffer()))
  writeFileSync(path.join(out, 'music.json'), JSON.stringify({ made: p.made, seconds: p.seconds, tail, at: new Date().toISOString(), headers: Object.fromEntries(r.headers), plan: p.body }, null, 2))
  console.log(`public/${p.id}/music.mp3`)
}
