// `vibereel review <video> [--changed] [--threshold <n>]`: what an agent reads to check its film. From the video's
// preview (`render --preview`, rendered again first when it is missing or older than the project's files), FFmpeg's
// mpdecimate picks the frames where the picture has changed since the last one it kept, plus the first and last. They
// are extracted at the preview's size to out/review/<video>/<frame>.png and listed in index.json with their time, the beat's narration line and whether
// they changed since the last review: each is compared by SSIM with the previous run's still of the same frame, kept in
// previous/. sheet-1.jpg, sheet-2.jpg, … show them twelve to a sheet, labelled (only the changed ones with --changed).
// `vibereel review <video> --frame <n> ...` instead renders exact frames full size from the composition, to
// out/review/<video>/frames/<n>.png, for checking one moment. `vibereel review <video> --beat <id>` renders only that
// beat's frames, as a preview, and reviews them the same way into out/review/<video>/beat-<id>/. With `--rects "<selector>,..."` each Live beat on the frame
// also prints where those elements are in its stage (stage px, as its camera measures a target), or that they are not
// in the page.
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { openBrowser, renderStill, selectComposition } from '@remotion/renderer'
import { z } from 'zod'
import { parseFile, projectId } from './load'
import { ffmpeg } from './master'
import { launchChrome, needTools } from './prereq'
import { previewFiles, render, renderBeat, timelineSchema, withBundle } from './render'
import { rectsLog, rectsProp, splitSelectors, type RectsReport } from '../parts/probe'

const usage = 'Usage: vibereel review <video> [--beat <id>] [--changed] [--threshold <1-255>] | vibereel review <video> --frame <n> ... [--rects "<selector>,..."]'

// mpdecimate compares each frame with the last one it kept, in 8×8 blocks, so a gradual change (a crossfade, a row
// sliding in, a slow camera move) adds up until it counts. A frame is kept when one block differs by more than the
// threshold a pixel on average (hi, 0–255), or a third of them by 5/12 of it (lo, as FFmpeg's own hi:lo). FFmpeg's
// default, 12, keeps any motion; 96 keeps a line of text typed or a box ticked at the preview's half size, and a camera
// drifting for a second or two.
const defaultThreshold = 96
// Changes less than 0.4 s apart are one change, a burst of motion: its last frame is kept. Shorter than PySceneDetect's
// half second (its minimum scene length), because mpdecimate keeps a frame only once change has added up: a cursor
// gliding to a button just after typing is a new change. A burst lasting longer than 3 s (a camera drifting through a
// whole shot) gives a frame every 3 s.
const burst = 0.4
const longest = 3
// A frame whose SSIM with the last review's still of the same frame is below this changed. Re-encoding an unchanged
// film moves SSIM a little in the frames after a change, through x264's references.
const unchanged = 0.995
const perSheet = 12

type Status = 'new' | 'changed' | 'same'
type Still = { frame: number; time: number; beat?: string; line?: string; file: string; status: Status; ssim?: number }

function parse(args: string[]) {
  const [video, ...rest] = args
  if (!video || video.startsWith('-')) throw new Error(usage)
  let changed = false
  let threshold = defaultThreshold
  const frames: number[] = []
  let rects: string[] | undefined
  let beat: string | undefined
  for (let i = 0; i < rest.length; i++) {
    const flag = rest[i]
    if (flag === '--changed') { changed = true; continue }
    if (flag === '--rects' && rest[i + 1] !== undefined) { rects = splitSelectors(rest[++i] ?? ''); continue }
    if (flag === '--beat' && rest[i + 1] && !rest[i + 1]?.startsWith('-')) { beat = rest[++i]; continue }
    const value = Number(rest[++i])
    if (flag === '--threshold' && value >= 1 && value <= 255) threshold = value
    else if (flag === '--frame' && Number.isInteger(value) && value >= 0) frames.push(value)
    else throw new Error(usage)
  }
  if ((rects && (!rects.length || !frames.length)) || (beat && frames.length)) throw new Error(usage)
  return { video: projectId(video, 'video'), changed, threshold, frames, rects, beat }
}

// When the project's files last changed: every file but node_modules/, out/ and dot directories other than .vibereel/.
function newest(dir = '.'): number {
  let time = 0
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || (dir === '.' && entry.name === 'out') || (entry.name.startsWith('.') && entry.name !== '.vibereel')) continue
    const file = path.join(dir, entry.name)
    time = Math.max(time, entry.isDirectory() ? newest(file) : statSync(file).mtimeMs)
  }
  return time
}

const probed = z.object({ streams: z.tuple([z.object({ r_frame_rate: z.string(), nb_frames: z.coerce.number() })]) })
function probe(file: string) {
  const run = spawnSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=r_frame_rate,nb_frames', '-of', 'json', file], { encoding: 'utf8' })
  if (run.status !== 0) throw new Error(`ffprobe could not read ${file}: ${run.stderr.trim() || run.error?.message}`)
  const { streams: [stream] } = probed.parse(JSON.parse(run.stdout))
  const [num = 0, den = 1] = stream.r_frame_rate.split('/').map(Number)
  return { fps: num / den, frames: stream.nb_frames }
}

// The frames where the picture has changed since the last one kept (FFmpeg's mpdecimate, showinfo printing each), the
// last of each burst, with the first and last frame.
export function changes(file: string, fps: number, frames: number, threshold: number) {
  const log = ffmpeg(['-i', file, '-an', '-vf', `mpdecimate=hi=${64 * threshold}:lo=${Math.round((64 * threshold * 5) / 12)}:frac=0.33,showinfo`, '-f', 'null', '-'])
  const kept: number[] = []
  let start = 0
  for (const [, t] of log.matchAll(/pts_time:([\d.]+)/gu)) {
    const frame = Math.round(Number(t) * fps)
    if (kept.length && frame - (kept.at(-1) ?? 0) < burst * fps && frame - start < longest * fps) kept[kept.length - 1] = frame
    else { kept.push(frame); start = frame }
  }
  return [...new Set([0, ...kept, frames - 1])].sort((a, b) => a - b)
}

// The frames, from one pass of FFmpeg over the video, to dir/<frame>.png, numbered in the film: the video's frame n is
// the film's offset + n (a beat's preview starts at the beat).
function extract(file: string, frames: number[], dir: string, offset: number) {
  const staged = mkdtempSync(path.join(dir, '.frames-'))
  ffmpeg(['-i', file, '-an', '-vf', `select='${frames.map((f) => `eq(n,${f})`).join('+')}'`, '-fps_mode', 'passthrough', path.join(staged, '%d.png')])
  frames.forEach((frame, i) => { renameSync(path.join(staged, `${i + 1}.png`), path.join(dir, `${frame + offset}.png`)) })
  rmSync(staged, { recursive: true, force: true })
}

const ssim = (a: string, b: string) => Number(/All:([\d.]+)/u.exec(ffmpeg(['-i', a, '-i', b, '-lavfi', 'ssim', '-f', 'null', '-']))?.[1])

const escape = (text: string) => text.replace(/[&<>"]/gu, (c) => `&#${c.charCodeAt(0)};`)

// One sheet: the stills three to a row, each labelled with its frame, time, status and line. Chrome lays it out, because
// FFmpeg builds without drawtext (Homebrew's, Remotion's) cannot write text.
async function sheet(browser: import('playwright').Browser, stills: Still[], out: string) {
  const html = `<!doctype html><meta charset="utf-8"><style>
    body { margin: 0; padding: 12px; width: 1896px; background: #fff; display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px 12px; font: 20px/1.3 ui-monospace, Menlo, monospace }
    figure { margin: 0 } img { width: 100%; display: block; border: 1px solid #bbb } figcaption { padding-top: 4px } b { color: #c00 } i { font: italic 19px/1.3 Georgia, serif }
  </style>${stills.map((s) => `<figure><img src="${pathToFileURL(path.resolve(s.file)).href}"><figcaption>${s.frame} · ${s.time.toFixed(2)} s${s.status === 'same' ? '' : ` · <b>${s.status}</b>`}${s.line === undefined ? '' : `<br>${escape(s.beat ?? '')}: <i>${escape(s.line)}</i>`}</figcaption></figure>`).join('')}`
  const dir = mkdtempSync(path.join(tmpdir(), 'vibereel-sheet-'))
  try {
    writeFileSync(path.join(dir, 'sheet.html'), html)
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } })
    await page.goto(pathToFileURL(path.join(dir, 'sheet.html')).href, { waitUntil: 'load' })
    await page.screenshot({ path: out, type: 'jpeg', quality: 85, fullPage: true })
    await page.close()
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

const at = (r: RectsReport['rects'][number]) => r.error ?? (r.count ? `x ${r.x} y ${r.y} w ${r.w} h ${r.h}${r.count > 1 ? ` (first of ${r.count})` : ''}` : 'not in the page')

// What each Live beat on the frame logged for --rects.
function printRects(frame: number, reports: RectsReport[]) {
  if (!reports.length) console.log(`  no Live beat at frame ${frame}`)
  for (const [i, report] of reports.entries()) {
    console.log(`  Live${reports.length > 1 ? ` ${i + 1}` : ''}, stage ${report.width}x${report.height}, its frame ${report.frame}:`)
    const pad = Math.max(...report.rects.map((r) => r.selector.length))
    for (const r of report.rects) console.log(`    ${r.selector.padEnd(pad)}  ${at(r)}`)
  }
}

// Exact frames, full size, from the composition: no preview needed.
async function exactFrames(video: string, frames: number[], rects?: string[]) {
  const dir = path.join('out', 'review', video, 'frames')
  mkdirSync(dir, { recursive: true })
  await withBundle(async (bundle) => {
    const composition = await selectComposition({ serveUrl: bundle, id: video, logLevel: 'error' })
    const outside = frames.find((f) => f >= composition.durationInFrames)
    if (outside !== undefined) throw new Error(`${video} has frames 0–${composition.durationInFrames - 1}: no frame ${outside}.`)
    const browser = await openBrowser('chrome', { logLevel: 'error' })
    try {
      for (const frame of frames) {
        const output = path.join(dir, `${frame}.png`)
        const reports: RectsReport[] = []
        await renderStill({
          serveUrl: bundle, composition, frame, output, puppeteerInstance: browser, logLevel: 'error',
          ...(rects && {
            inputProps: { [rectsProp]: rects },
            onBrowserLog: ({ text }) => {
              if (!text.startsWith(rectsLog)) return
              reports.push(JSON.parse(text.slice(rectsLog.length)) as RectsReport)
            },
          }),
        })
        console.log(output)
        if (rects) printRects(frame, reports)
      }
    } finally {
      await browser.close({ silent: true })
    }
  })
}

type Segments = z.infer<typeof timelineSchema>['segments']

export async function review(args: string[]) {
  const { video, changed, threshold, frames, rects, beat } = parse(args)
  if (frames.length) return exactFrames(video, frames, rects)
  needTools('ffmpeg', 'ffprobe')
  if (beat) {
    const part = await renderBeat(video, beat)
    return reviewStills({ file: part.file, offset: part.start, segments: part.segments, dir: path.join('out', 'review', video, `beat-${part.name.replace(':', '.')}`), threshold, changed })
  }
  const files = previewFiles(video)
  if (!existsSync(files.video) || statSync(files.video).mtimeMs < newest()) await render(['--preview', video])
  const timeline = existsSync(files.timeline) ? parseFile(timelineSchema, files.timeline) : undefined
  return reviewStills({ file: files.video, offset: 0, segments: timeline?.segments, dir: path.join('out', 'review', video), threshold, changed })
}

// The stills of a preview (the film's, or one beat's whose first frame is the film's `offset`), their index and sheets.
async function reviewStills({ file, offset, segments, dir, threshold, changed }: { file: string; offset: number; segments: Segments | undefined; dir: string; threshold: number; changed: boolean }) {
  const { fps, frames: length } = probe(file)
  const picked = changes(file, fps, length, threshold)

  // This run's stills replace the last run's, which move to previous/ to compare with.
  const previous = path.join(dir, 'previous')
  rmSync(previous, { recursive: true, force: true })
  mkdirSync(previous, { recursive: true })
  for (const entry of readdirSync(dir)) {
    if (entry.endsWith('.png') || entry === 'index.json') renameSync(path.join(dir, entry), path.join(previous, entry))
    else if (/^sheet-\d+\.jpg$/u.test(entry)) rmSync(path.join(dir, entry))
  }
  extract(file, picked, dir, offset)

  const stills: Still[] = picked.map((n) => {
    const frame = n + offset
    const still = path.join(dir, `${frame}.png`)
    const before = path.join(previous, `${frame}.png`)
    const segment = segments?.findLast((s) => s.startFrame <= frame)
    const score = existsSync(before) ? ssim(before, still) : undefined
    const status: Status = score === undefined ? 'new' : score < unchanged ? 'changed' : 'same'
    return { frame, time: Number((frame / fps).toFixed(3)), ...(segment && { beat: segment.variant ? `${segment.beat}:${segment.variant}` : segment.beat, line: segment.line }), file: still, status, ...(score !== undefined && { ssim: score }) }
  })
  writeFileSync(path.join(dir, 'index.json'), `${JSON.stringify(stills, null, 2)}\n`)

  const shown = changed ? stills.filter((s) => s.status !== 'same') : stills
  const sheets = Array.from({ length: Math.ceil(shown.length / perSheet) }, (_, i) => path.join(dir, `sheet-${i + 1}.jpg`))
  if (sheets.length) {
    const browser = await launchChrome()
    try {
      for (const [i, out] of sheets.entries()) await sheet(browser, shown.slice(i * perSheet, (i + 1) * perSheet), out)
    } finally {
      await browser.close()
    }
  }
  for (const out of sheets) console.log(out)
  const moved = stills.filter((s) => s.status !== 'same').length
  const first = !existsSync(path.join(previous, 'index.json'))
  console.log(`${stills.length} frames${first ? ', all new (no earlier review to compare)' : `, ${moved} changed since the last review`}: ${path.join(dir, 'index.json')}`)
}
