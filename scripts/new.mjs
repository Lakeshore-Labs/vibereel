import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const [name, ...extra] = process.argv.slice(2)
if (!name || extra.length || !/^[a-z0-9][a-z0-9-]*$/.test(name)) {
  throw new Error('Usage: pnpm new <name> (lowercase letters, digits and hyphens)')
}
const template = fileURLToPath(new URL('../projects/_template/', import.meta.url))
const dest = path.resolve('projects', name)
mkdirSync(dest)
try {
  cpSync(template, dest, { recursive: true, filter: source => !['node_modules', 'out', 'dist'].includes(path.basename(source)) })
  const file = path.join(dest, 'package.json')
  const pkg = JSON.parse(readFileSync(file, 'utf8'))
  pkg.name = name + '-film'
  writeFileSync(file, JSON.stringify(pkg, null, 2) + '\n')
} catch (error) {
  rmSync(dest, { recursive: true, force: true })
  throw error
}
console.log(`Created projects/${name}. Run pnpm install, then pnpm --dir projects/${name} studio.`)
