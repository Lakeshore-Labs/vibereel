import { pick } from './Root'
import { Panel, Shot, PhoneShot } from './parts'
import { versions } from './versions'
import { voiceFiles } from '@lakeshore-labs/video-vibe/voice-files'

const asset = /^[\w-]+\/[\w.-]+\.\w+$/
export function filmAssets(has: (file: string) => boolean) {
  const files = new Set<string>()
  const ids = new Set<string>()
  // A recording is named by a Shot's id or a Panel's src; a still by its path, anywhere in a part's props.
  const walk = (v: any) => {
    if (Array.isArray(v)) return v.forEach(walk)
    if (!v || typeof v !== 'object') return
    const p = v.props ?? v
    for (const [k, x] of Object.entries(p)) {
      if (typeof x === 'string' && asset.test(x)) files.add(x)
      else if (typeof x === 'string' && ((k === 'id' && (v.type === Shot || v.type === PhoneShot)) || (k === 'src' && v.type === Panel))) ids.add(x)
      else if (typeof x === 'object') walk(x)
    }
  }
  for (const b of new Set(Object.values(versions).flat().map(pick))) {
    b.sources.forEach((id) => ids.add(id))
    walk(b.parts({ beat: b, recs: {} }).map((part) => part.el))
    for (const file of [...Object.values(voiceFiles(b.id, b.variant)), `${b.id}/music.mp3`, `${b.id}/music.json`]) {
      if (has(file)) files.add(file)
    }
  }
  for (const id of ids) files.add(`${id}/footage.mp4`).add(`${id}/events.json`)
  return [...files].sort()
}
