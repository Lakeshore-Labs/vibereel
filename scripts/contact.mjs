import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { parseArgs } from 'node:util'
import { getChromeExecutable } from './browser.mjs'
import { projectId, publicBeat } from './project-paths.mjs'

const { positionals, values } = parseArgs({ allowPositionals: true, options: {
  composition: { type: 'boolean' }, project: { type: 'string', default: '.' }, out: { type: 'string' }, entry: { type: 'string' },
} })
if (positionals.length !== 1 || (values.entry && !values.composition)) throw new Error('Usage: video-vibe contact <beat> | --composition <id> [--entry src/index.ts] [--project dir] [--out parent-dir]')
const id = projectId(positionals[0], values.composition ? 'composition' : 'beat')
const root = path.resolve(values.project)
const parent = values.out ? path.resolve(values.out) : path.join(root, 'out/contact')
mkdirSync(parent, { recursive: true })
const out = mkdtempSync(path.join(parent, (values.composition ? 'cut-' : 'beat-') + id + '-'))
const filename = i => String(i + 1).padStart(3, '0') + '.png'
try {
  const labels = values.composition ? await compositionFrames() : recordingFrames()
  if (!labels.length) throw new Error(`No ${values.composition ? 'parts' : 'marks'} found for "${id}".`)
  const escape = s => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
  const figures = labels.map((label, i) => `<figure><a href="${filename(i)}"><img src="${filename(i)}" alt=""></a><figcaption>${escape(label)}</figcaption></figure>`)
  writeFileSync(path.join(out, 'index.html'), `<!doctype html><meta charset="utf-8"><title>${escape(id)} contact sheet</title><style>body{font:16px system-ui;margin:2rem}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr));gap:1.5rem}figure{margin:0}img{width:100%}</style><h1>${escape(id)}</h1><main>${figures.join('\n')}</main>`)
  console.log(path.join(out, 'index.html'))
} catch (error) {
  rmSync(out, { recursive: true, force: true })
  throw error
}

function recordingFrames() {
  const dir = publicBeat(root, id)
  const failed = path.join(dir, 'failed.json')
  if (existsSync(failed)) throw new Error(JSON.parse(readFileSync(failed, 'utf8')).message || `The last take of "${id}" failed. Record it again.`)
  const events = path.join(dir, 'events.json')
  const input = path.join(dir, 'footage.mp4')
  if (!existsSync(events) || !existsSync(input)) throw new Error(`Missing footage.mp4 or events.json in ${dir}. Record or import "${id}" first.`)
  const recording = JSON.parse(readFileSync(events, 'utf8'))
  return recording.events.filter(e => e.type ? e.type === 'mark' : e.x == null && e.y == null && e.cmd == null).map((event, i) => {
    if (!Number.isFinite(event.t)) throw new Error(`Invalid mark time for "${event.name}".`)
    const dest = path.join(out, filename(i))
    const ffmpeg = args => execFileSync('ffmpeg', ['-nostdin', '-v', 'error', '-y', ...args, '-an', dest])
    ffmpeg(['-ss', String(Math.max(0, event.t)), '-i', input, '-frames:v', '1'])
    // A mark at the exact end can lie beyond the last displayed frame.
    if (!existsSync(dest)) ffmpeg(['-sseof', '-1', '-i', input, '-update', '1'])
    if (!existsSync(dest) || !statSync(dest).size) throw new Error(`Could not extract "${event.name}" from ${input}.`)
    return `${event.name} · ${event.t.toFixed(3)} s`
  })
}

async function compositionFrames() {
  // Use the film's matching CLI/renderer and its entry point, public dir and bundler config.
  const requireFilm = createRequire(path.join(root, 'package.json'))
  const manifest = requireFilm.resolve('@remotion/cli/package.json')
  const cli = path.resolve(path.dirname(manifest), requireFilm(manifest).bin.remotion)
  const { openBrowser, selectComposition, renderStill } = createRequire(manifest)('@remotion/renderer')
  const temp = mkdtempSync(path.join(tmpdir(), 'video-vibe-contact-'))
  const serveUrl = path.join(temp, 'bundle')
  let browser
  try {
    execFileSync(process.execPath, [cli, 'bundle', ...(values.entry ? [values.entry] : []), '--out-dir=' + serveUrl, '--disable-git-source'], { cwd: root, stdio: ['ignore', 'pipe', 'inherit'] })
    const browserExecutable = getChromeExecutable()
    browser = await openBrowser('chrome', { browserExecutable })
    const options = { serveUrl, browserExecutable, puppeteerInstance: browser }
    const composition = await selectComposition({ ...options, id })
    if (!Array.isArray(composition.props.segments)) throw new Error(`"${id}" must expose part starts from Video Vibe createComposition().`)
    const labels = []
    for (const segment of composition.props.segments) {
      for (const [i, frame] of segment.parts.entries()) {
        await renderStill({ ...options, composition, frame, output: path.join(out, filename(labels.length)), imageFormat: 'png' })
        labels.push(`${segment.beat}${segment.variant ? ':' + segment.variant : ''} · part ${i + 1} · frame ${frame}`)
      }
    }
    return labels
  } finally {
    try { await browser?.close({ silent: true }) } finally { rmSync(temp, { recursive: true, force: true }) }
  }
}
