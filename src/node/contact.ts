// `video-vibe contact <recording>`: a contact sheet of a take, one still at each mark or labelled step. With
// `--composition <id>`, one at each part start of a composition made with createComposition().
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { parseArgs } from 'node:util'
import { z } from 'zod'
import { getChromeExecutable } from '../../scripts/browser.mjs'
import { failedSchema, recordedSchema } from '../artifacts'
import { projectId } from './load'

const filename = (i: number) => String(i + 1).padStart(3, '0') + '.png'
const escape = (s: string) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')

export async function contact(argv: string[]) {
  const { positionals, values } = parseArgs({ args: argv, allowPositionals: true, options: {
    composition: { type: 'boolean' }, project: { type: 'string', default: '.' }, out: { type: 'string' }, entry: { type: 'string' },
  } })
  if (positionals.length !== 1 || (values.entry && !values.composition)) throw new Error('Usage: video-vibe contact <recording> | --composition <id> [--entry src/index.ts] [--project dir] [--out parent-dir]')
  const id = projectId(positionals[0], values.composition ? 'composition' : 'beat')
  const root = path.resolve(values.project)
  const parent = values.out ? path.resolve(values.out) : path.join(root, 'out/contact')
  mkdirSync(parent, { recursive: true })
  const out = mkdtempSync(path.join(parent, (values.composition ? 'cut-' : 'beat-') + id + '-'))
  try {
    const labels = values.composition ? await compositionFrames(root, id, out, values.entry) : recordingFrames(root, id, out)
    if (!labels.length) throw new Error(`No ${values.composition ? 'parts' : 'marks'} found for "${id}".`)
    const figures = labels.map((label, i) => `<figure><a href="${filename(i)}"><img src="${filename(i)}" alt=""></a><figcaption>${escape(label)}</figcaption></figure>`)
    writeFileSync(path.join(out, 'index.html'), `<!doctype html><meta charset="utf-8"><title>${escape(id)} contact sheet</title><style>body{font:16px system-ui;margin:2rem}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr));gap:1.5rem}figure{margin:0}img{width:100%}</style><h1>${escape(id)}</h1><main>${figures.join('\n')}</main>`)
    console.log(path.join(out, 'index.html'))
  } catch (error) {
    rmSync(out, { recursive: true, force: true })
    throw error
  }
}

function recordingFrames(root: string, id: string, out: string) {
  const dir = path.join(root, 'public', id)
  const failed = path.join(dir, 'failed.json')
  if (existsSync(failed)) throw new Error(failedSchema.parse(JSON.parse(readFileSync(failed, 'utf8'))).message || `The last take of "${id}" failed. Record it again.`)
  const events = path.join(dir, 'events.json')
  const input = path.join(dir, 'footage.mp4')
  if (!existsSync(events) || !existsSync(input)) throw new Error(`Missing footage.mp4 or events.json in ${dir}. Record or import "${id}" first.`)
  const recording = recordedSchema.parse(JSON.parse(readFileSync(events, 'utf8')))
  // Marks, and the labelled steps of a recording file (unlabelled ones are logged as step-<n>).
  return recording.events.filter((e) => (e.type ? e.type === 'mark' || (e.type === 'step' && !/^step-\d+$/.test(e.name)) : e.x == null && e.y == null && e.cmd == null)).map((event, i) => {
    const dest = path.join(out, filename(i))
    const ffmpeg = (args: string[]) => execFileSync('ffmpeg', ['-nostdin', '-v', 'error', '-y', ...args, '-an', dest])
    ffmpeg(['-ss', String(Math.max(0, event.t)), '-i', input, '-frames:v', '1'])
    // A mark at the exact end can lie beyond the last displayed frame.
    if (!existsSync(dest)) ffmpeg(['-sseof', '-1', '-i', input, '-update', '1'])
    if (!existsSync(dest) || !statSync(dest).size) throw new Error(`Could not extract "${event.name}" from ${input}.`)
    return `${event.name} · ${event.t.toFixed(3)} s`
  })
}

// The film's own @remotion/renderer: the three functions this uses, with their documented signatures, checked to
// be functions.
type Browser = { close: (options: { silent: boolean }) => Promise<void> }
const fn = <F>() => z.custom<F>((v) => typeof v === 'function', 'a function')
const rendererModule = z.object({
  openBrowser: fn<(kind: 'chrome', options: { browserExecutable: string | undefined }) => Promise<Browser>>(),
  selectComposition: fn<(options: object) => Promise<{ props: unknown }>>(),
  renderStill: fn<(options: object) => Promise<unknown>>(),
})
const tsxProps = z.object({ segments: z.array(z.object({ beat: z.string(), variant: z.string().optional(), parts: z.array(z.number()) })) })

async function compositionFrames(root: string, id: string, out: string, entry: string | undefined) {
  // Use the film's matching CLI/renderer and its entry point, public dir and bundler config.
  const requireFilm = createRequire(path.join(root, 'package.json'))
  const manifest = requireFilm.resolve('@remotion/cli/package.json')
  const bin = z.object({ bin: z.object({ remotion: z.string() }) }).parse(requireFilm(manifest)).bin.remotion
  const cli = path.resolve(path.dirname(manifest), bin)
  const renderer = rendererModule.parse(createRequire(manifest)('@remotion/renderer'))
  const temp = mkdtempSync(path.join(tmpdir(), 'video-vibe-contact-'))
  const serveUrl = path.join(temp, 'bundle')
  let browser: Browser | undefined
  try {
    execFileSync(process.execPath, [cli, 'bundle', ...(entry ? [entry] : []), '--out-dir=' + serveUrl, '--disable-git-source'], { cwd: root, stdio: ['ignore', 'pipe', 'inherit'] })
    const browserExecutable = getChromeExecutable()
    browser = await renderer.openBrowser('chrome', { browserExecutable })
    const options = { serveUrl, browserExecutable, puppeteerInstance: browser }
    const composition = await renderer.selectComposition({ ...options, id })
    const tsx = tsxProps.safeParse(composition.props)
    if (!tsx.success) throw new Error(`"${id}" must expose part starts from Video Vibe createComposition().`)
    const starts = tsx.data.segments.flatMap((s) => s.parts.map((frame, i) => ({ frame, label: `${s.beat}${s.variant ? ':' + s.variant : ''} · part ${i + 1} · frame ${frame}` })))
    for (const [i, { frame }] of starts.entries()) {
      await renderer.renderStill({ ...options, composition, frame, output: path.join(out, filename(i)), imageFormat: 'png' })
    }
    return starts.map((s) => s.label)
  } finally {
    try { await browser?.close({ silent: true }) } finally { rmSync(temp, { recursive: true, force: true }) }
  }
}
