// `vibereel board [video] [--port <n>]`: a review board for one film in the browser. A local server gives the page
// (dist/board/index.html, built from board/) the film's data as JSON (board-data.ts), its stills and MP4 from out/, and
// an event each time a file in videos/<video>/ or out/ changes, so the page stays current. Send appends the edits and
// notes to videos/<video>/feedback.md, one entry each, for the role that owns it; the board never edits a role's file.
// It starts Remotion Studio for the Open in Studio links (board-studio.ts) and stops it on exit.
// `--snapshot <out.html>` writes the same page as one file, with the data and stills inlined and sending off.
import { spawnSync } from 'node:child_process'
import { appendFileSync, createReadStream, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, watch, writeFileSync, type FSWatcher } from 'node:fs'
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { z } from 'zod'
import { feedbackEntries, feedbackHeader, type Edit } from '../board'
import { boardData } from './board-data'
import { startPlayer } from './board-player'
import { startStudio } from './board-studio'
import { projectId } from './load'

const usage = 'Usage: vibereel board [video] [--port <n>] | vibereel board [video] --snapshot <out.html>'

function parseArgs(args: string[]) {
  let video: string | undefined
  let port = 4321
  let snapshot: string | undefined
  for (let i = 0; i < args.length; i++) {
    const arg = args[i] ?? ''
    if (arg === '--port' && Number.isInteger(Number(args[i + 1]))) port = Number(args[++i])
    else if (arg === '--snapshot' && args[i + 1]) snapshot = args[++i]
    else if (!arg.startsWith('-') && !video) video = projectId(arg, 'video')
    else throw new Error(usage)
  }
  return { video, port, snapshot }
}

// The film: the one named, or the only one in videos/ with handoff files.
function pickVideo(project: string, named: string | undefined): string {
  const videos = path.join(project, 'videos')
  if (named) {
    if (!existsSync(path.join(videos, named))) throw new Error(`No video at videos/${named}`)
    return named
  }
  const films = existsSync(videos) ? readdirSync(videos).filter((v) => existsSync(path.join(videos, v, 'brief.md')) || existsSync(path.join(videos, v, 'script.md'))) : []
  if (films.length === 1 && films[0]) return films[0]
  throw new Error(films.length ? `Which film? vibereel board <video>: ${films.join(', ')}` : 'No film in the pipeline yet: make-film starts with research, which writes videos/<slug>/brief.md.')
}

const page = () => {
  const file = fileURLToPath(new URL('./board/index.html', import.meta.url))
  if (!existsSync(file)) throw new Error(`The board's page is not built (${file}): run pnpm build in vibereel.`)
  return readFileSync(file, 'utf8')
}

const parts = ['vo', 'on-screen', 'shot', 'storyboard', 'take', 'cut'] as const
const targetSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('brief'), label: z.string().min(1) }),
  z.object({ kind: z.literal('cell'), table: z.string().min(1), row: z.string(), column: z.string().min(1) }),
  z.object({ kind: z.literal('beat'), beat: z.string().min(1), part: z.enum(parts), still: z.string().optional(), frame: z.int().optional() }),
])
const editsSchema = z.array(z.object({ target: targetSchema, before: z.string().optional(), after: z.string().optional(), note: z.string().optional() })
  .refine((e) => (e.before !== undefined && e.after !== undefined && e.before !== e.after) || e.note?.trim(), 'an edit (before and after) or a note')).min(1)

// Appends the edits to feedback.md (made with its header the first time; set back to open after), and returns them.
function writeFeedback(project: string, video: string, edits: Edit[]): string {
  const file = path.join(project, 'videos', video, 'feedback.md')
  const text = feedbackEntries(edits, boardData(project, video, (f) => f).next, new Date().toISOString())
  if (!existsSync(file)) writeFileSync(file, feedbackHeader(video))
  else {
    const old = readFileSync(file, 'utf8')
    const opened = old.replace(/^(---\r?\n[\s\S]*?^status:)[ \t]*\S+/mu, '$1 open')
    if (opened !== old) writeFileSync(file, opened)
  }
  appendFileSync(file, text)
  return text
}

const send = (res: ServerResponse, status: number, type: string, body: string | Buffer) => {
  res.writeHead(status, { 'content-type': type, 'cache-control': 'no-store' })
  res.end(body)
}
const types: Record<string, string> = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.mp4': 'video/mp4' }
// What the player's bundle and the project's public dir hold, besides stills and video.
const playerTypes: Record<string, string> = {
  ...types, '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.gif': 'image/gif',
  '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.m4a': 'audio/mp4', '.aac': 'audio/aac', '.ogg': 'audio/ogg', '.webm': 'video/webm', '.mov': 'video/quicktime',
  '.woff': 'font/woff', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.otf': 'font/otf', '.wasm': 'application/wasm', '.pdf': 'application/pdf', '.txt': 'text/plain', '.html': 'text/html',
}

// The player's page (it tells the board when its bundle does not load): the bundle, with staticFile() and getStaticFiles() on the project's public dir, as Studio sets them.
const playerPage = (files: unknown) => `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<style>html,body{margin:0;background:#000;overflow:hidden}</style>
<script>window.remotion_staticBase='/player/public';window.remotion_envVariables='{}';window.remotion_staticFiles=${JSON.stringify(files).replace(/</gu, '\\u003c')}</script></head>
<body><div id="player"></div><script src="bundle.js" onerror="parent.postMessage({type:'vibereel-player',composition:new URLSearchParams(location.search).get('composition'),status:'error',message:'The player did not load.'},'*')"></script></body></html>`

// A file, with byte ranges so video and audio can seek.
function sendFile(req: IncomingMessage, res: ServerResponse, file: string, cache = 'no-cache') {
  const type = playerTypes[path.extname(file).toLowerCase()] ?? 'application/octet-stream'
  const size = statSync(file).size
  const range = /^bytes=(\d*)-(\d*)$/u.exec(req.headers.range ?? '')
  if (!range) {
    res.writeHead(200, { 'content-type': type, 'content-length': size, 'accept-ranges': 'bytes', 'cache-control': cache })
    createReadStream(file).pipe(res)
    return
  }
  const start = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2]))
  const end = range[1] && range[2] ? Math.min(Number(range[2]), size - 1) : size - 1
  if (start > end || start >= size) {
    res.writeHead(416, { 'content-range': `bytes */${size}` })
    res.end()
    return
  }
  res.writeHead(206, { 'content-type': type, 'content-length': end - start + 1, 'content-range': `bytes ${start}-${end}/${size}`, 'accept-ranges': 'bytes', 'cache-control': cache })
  createReadStream(file, { start, end }).pipe(res)
}

function serve(project: string, video: string, port: number) {
  const html = page()
  const clients = new Set<ServerResponse>()
  const out = path.join(project, 'out')
  let studio: string | undefined
  let built: string | undefined
  const data = () => ({
    ...boardData(project, video, (f) => `/file/${f.split(path.sep).map(encodeURIComponent).join('/')}?v=${statSync(path.join(project, f)).mtimeMs.toFixed(0)}`, studio),
    ...(built && { player: `/player/${built}/` }),
  })

  const server = createServer((req, res) => {
    const url = new URL(req.url ?? '/', 'http://localhost')
    if (req.method === 'GET' && url.pathname === '/') {
      send(res, 200, 'text/html; charset=utf-8', html)
      return
    }
    if (req.method === 'GET' && url.pathname === '/api/board') {
      send(res, 200, 'application/json', JSON.stringify(data()))
      return
    }
    if (req.method === 'GET' && url.pathname === '/api/events') {
      res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store', connection: 'keep-alive' })
      res.write(': board\n\n')
      clients.add(res)
      req.on('close', () => { clients.delete(res) })
      return
    }
    if (req.method === 'GET' && url.pathname.startsWith('/file/')) {
      // Only stills and renders under out/.
      const file = path.resolve(project, decodeURIComponent(url.pathname.slice('/file/'.length)))
      if (types[path.extname(file).toLowerCase()] && file.startsWith(out + path.sep) && existsSync(file) && statSync(file).isFile()) sendFile(req, res, file)
      else send(res, 404, 'text/plain', 'Not found')
      return
    }
    if (req.method === 'GET' && url.pathname.startsWith('/player/')) {
      // The live player: the project's public dir (staticFile) under public/, and each build under its version, its
      // page at the folder's root.
      const [version = '', ...rest] = decodeURIComponent(url.pathname.slice('/player/'.length)).split('/')
      const name = rest.join('/')
      // The page for any build: one already removed fails to load its bundle, and says so to the board.
      if (player && version !== 'public' && /^\w+$/u.test(version) && !name) {
        send(res, 200, 'text/html; charset=utf-8', playerPage(player.staticFiles('/player/public')))
        return
      }
      const root = !player ? undefined : version === 'public' ? player.publicDir : player.build(version)
      if (!root) {
        send(res, 404, 'text/plain', 'Not found')
        return
      }
      const file = path.resolve(root, name)
      // A build never changes, so its files are cached; the public dir's are not.
      if (file.startsWith(root + path.sep) && existsSync(file) && statSync(file).isFile()) sendFile(req, res, file, version === 'public' ? 'no-cache' : 'max-age=31536000, immutable')
      else send(res, 404, 'text/plain', 'Not found')
      return
    }
    if (req.method === 'POST' && url.pathname === '/api/feedback') {
      let body = ''
      req.on('data', (chunk: Buffer) => { body += chunk.toString() })
      req.on('end', () => {
        try {
          const edits = editsSchema.parse(JSON.parse(body)) as Edit[]
          send(res, 200, 'application/json', JSON.stringify({ written: writeFeedback(project, video, edits), file: path.join('videos', video, 'feedback.md') }))
        } catch (error) {
          send(res, 400, 'application/json', JSON.stringify({ error: error instanceof Error ? error.message : String(error) }))
        }
      })
      return
    }
    send(res, 404, 'text/plain', 'Not found')
  })

  // A change in the film's folder or out/ tells each page to fetch the data again (once a burst of writes settles).
  let timer: NodeJS.Timeout | undefined
  const changed = () => {
    clearTimeout(timer)
    timer = setTimeout(() => { for (const c of clients) c.write('event: change\ndata: {}\n\n') }, 300)
  }
  const watchers: FSWatcher[] = [path.join(project, 'videos', video), out].filter((d) => existsSync(d)).map((d) => watch(d, { recursive: true }, changed))
  const ping = setInterval(() => { for (const c of clients) c.write(': ping\n\n') }, 25_000)
  // The links go to the Studio's port once it is known; the pages fetch the data again to pick it up.
  const stopStudio = startStudio(project, (url) => {
    studio = url
    changed()
  })
  // The live player, rebuilt as the project changes; each build tells the pages to load it again.
  const player = startPlayer(project, {
    built: (hash) => {
      if (!built) console.log('vibereel board: the film plays live from the project\'s compositions')
      built = hash
      changed()
    },
    failed: (message) => {
      console.log(`vibereel board: the film can't play live (${message}); the board shows the rendered MP4`)
      built = undefined
      changed()
    },
  })
  server.on('close', () => {
    for (const w of watchers) w.close()
    clearInterval(ping)
    stopStudio()
    player?.stop()
  })
  for (const signal of ['SIGINT', 'SIGTERM'] as const) {
    process.once(signal, () => {
      stopStudio()
      player?.stop()
      process.exit(0)
    })
  }
  server.listen(port, '127.0.0.1', () => {
    console.log(`vibereel board: http://localhost:${port} (${video}; Ctrl-C to stop)`)
  })
  return server
}

// A still as a data URL, made smaller with FFmpeg (1600 px wide JPEG) when it can, so the snapshot stays light.
function inline(project: string, file: string, scratch: string): string {
  const full = path.join(project, file)
  if (file.endsWith('.mp4')) return pathToFileURL(full).href
  const small = path.join(scratch, `${String(readdirSync(scratch).length)}.jpg`)
  const run = spawnSync('ffmpeg', ['-v', 'error', '-y', '-i', full, '-vf', "scale='min(1600,iw)':-2", '-q:v', '3', small], { stdio: 'ignore' })
  if (run.status === 0 && existsSync(small)) return `data:image/jpeg;base64,${readFileSync(small).toString('base64')}`
  return `data:${types[path.extname(file).toLowerCase()] ?? 'image/png'};base64,${readFileSync(full).toString('base64')}`
}

function snapshot(project: string, video: string, out: string) {
  const scratch = mkdtempSync(path.join(tmpdir(), 'vibereel-board-'))
  try {
    const data = { ...boardData(project, video, (f) => inline(project, f, scratch)), snapshot: new Date().toISOString() }
    const script = `<script>window.__BOARD__=${JSON.stringify(data).replace(/</gu, '\\u003c')}</script>`
    writeFileSync(out, page().replace('</head>', () => `${script}</head>`))
    console.log(out)
  } finally {
    rmSync(scratch, { recursive: true, force: true })
  }
}

export function board(args: string[]) {
  const { video: named, port, snapshot: out } = parseArgs(args)
  const project = process.cwd()
  if (!existsSync(path.join(project, 'vibereel.config.yaml'))) throw new Error('No vibereel.config.yaml here: run vibereel board in the project directory.')
  const video = pickVideo(project, named)
  if (out) {
    snapshot(project, video, path.resolve(out))
    return undefined
  }
  return serve(project, video, port)
}
