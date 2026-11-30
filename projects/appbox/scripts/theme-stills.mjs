// node scripts/theme-stills.mjs: one still of each shell, cut from the themes recording (public/themes/footage.mp4)
// just before the next shell is picked, written to public/themes/<shell>.png at 1920 wide.
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import path from 'node:path'

const shells = ['Liquid', 'Ninety-five', 'HAL', 'Spine', 'Bar', 'Island', 'Classic']
const dir = path.resolve(import.meta.dirname, '..', 'public', 'themes')
const { events } = JSON.parse(readFileSync(path.join(dir, 'events.json'), 'utf8'))
const named = events.filter((e) => !e.x)
for (const name of shells) {
  const i = named.findIndex((e) => e.name === name)
  // the shell has settled once the next named step is about to happen
  const t = named[i + 1].t - 0.2
  const out = path.join(dir, `${name.toLowerCase()}.png`)
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', String(t), '-i', path.join(dir, 'footage.mp4'), '-frames:v', '1', '-vf', 'scale=1920:-1', out])
  console.log(out, t.toFixed(2))
}
