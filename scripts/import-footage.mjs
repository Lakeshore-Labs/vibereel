import { execFileSync } from 'node:child_process'
import { copyFileSync, existsSync, linkSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { parseArgs } from 'node:util'
import { publicBeat } from './project-paths.mjs'

const { positionals, values } = parseArgs({ allowPositionals: true, options: {
  project: { type: 'string', default: '.' }, mark: { type: 'string', multiple: true, default: [] },
} })
if (positionals.length !== 2) throw new Error('Usage: video-vibe import <beat> <file.mp4> [--mark name=seconds] [--project dir]')
const [beat, file] = positionals
const dir = publicBeat(values.project, beat)
const source = path.resolve(file)
const probe = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'V:0', '-show_streams', '-show_format', '-of', 'json', source], { encoding: 'utf8' }))
const video = probe.streams[0]
const duration = Number(video?.duration) || Number(probe.format.duration)
if (!probe.format.format_name.split(',').includes('mp4') || probe.format.tags?.major_brand?.trim() === 'qt' || !video || !(duration > 0 && Number.isFinite(duration))) throw new Error('Supply an MP4 with a video track and a known duration')
let { width, height } = video
const [aspectW, aspectH] = (video.sample_aspect_ratio ?? '').split(':').map(Number)
if (aspectW && aspectH) width = Math.round(width * aspectW / aspectH)
const rotation = video.side_data_list?.find(data => data.rotation !== undefined)?.rotation ?? 0
if (Math.abs(rotation % 180) === 90) [width, height] = [height, width]
const events = values.mark.map(mark => {
  const split = mark.lastIndexOf('=')
  const name = mark.slice(0, split).trim()
  const seconds = mark.slice(split + 1).trim()
  const t = Number(seconds)
  if (split < 1 || !name || !seconds || !Number.isFinite(t) || t < 0 || t > duration) {
    throw new Error(`Invalid --mark "${mark}". Use name=seconds between 0 and ${duration}.`)
  }
  return { name, t, type: 'mark' }
}).sort((a, b) => a.t - b.t)
const data = { duration, size: { width, height }, cutIn: events[0]?.t ?? 0, events }

mkdirSync(dir, { recursive: true })
const names = ['footage.mp4', 'events.json']
if (names.some(name => existsSync(path.join(dir, name)))) throw new Error(`Footage already exists in ${dir}. Choose a fresh beat ID to import another clip.`)
const stage = mkdtempSync(path.join(dir, '.import-'))
const published = []
try {
  copyFileSync(source, path.join(stage, names[0]))
  writeFileSync(path.join(stage, names[1]), JSON.stringify(data, null, 2) + '\n')
  for (const name of names) {
    const dest = path.join(dir, name)
    linkSync(path.join(stage, name), dest)
    published.push(dest)
  }
  rmSync(path.join(dir, 'failed.json'), { force: true })
} catch (error) {
  for (const dest of published) rmSync(dest, { force: true })
  throw error
} finally {
  rmSync(stage, { recursive: true, force: true })
}
console.log(`Imported ${beat}: ${duration.toFixed(2)}s, ${width}×${height}, ${events.length} marks.`)
