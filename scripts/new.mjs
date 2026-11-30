import { cpSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const [directory, ...extra] = process.argv.slice(2)
const flag = extra[0] === '--name' && extra.length === 2 && extra[1] && !extra[1].startsWith('-')
if (!directory || directory.startsWith('-') || (extra.length && !flag)) throw new Error('Usage: video-vibe new <directory> [--name <name>]')
const title = flag ? extra[1] : undefined
const template = fileURLToPath(new URL('../templates/film/', import.meta.url))
const dest = path.resolve(directory)
const name = (title ?? path.basename(dest)).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
if (!name) throw new Error('Use a name containing a letter or digit')
mkdirSync(path.dirname(dest), { recursive: true })
mkdirSync(dest)
try {
  cpSync(template, dest, { recursive: true, filter: source => !['node_modules', 'out', 'dist'].includes(path.basename(source)) })
  renameSync(path.join(dest, 'gitignore'), path.join(dest, '.gitignore'))
  const file = path.join(dest, 'package.json')
  const pkg = JSON.parse(readFileSync(file, 'utf8'))
  pkg.name = name + '-film'
  writeFileSync(file, JSON.stringify(pkg, null, 2) + '\n')
  if (title) {
    const brandFile = path.join(dest, 'brand.json')
    writeFileSync(brandFile, JSON.stringify({ ...JSON.parse(readFileSync(brandFile, 'utf8')), name: title }, null, 2) + '\n')
  }
} catch (error) {
  rmSync(dest, { recursive: true, force: true })
  throw error
}
console.log(`Created ${dest}. Run pnpm install and pnpm studio in that directory.`)
