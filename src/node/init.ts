// `vibereel init [dir]`: a project's skeleton (docs/design.md section 10), copied from templates/project: the config,
// the Remotion entry and config, components.json, .gitignore, .env.example, an example video that renders with nothing
// set up (a title, and a React component in components/ filmed with Live), an example recording of your own app, and the
// assets/ directory. It never overwrites a file. The MCP servers come with the vibereel plugin (.claude-plugin/), not the
// project.
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

// Template files whose names npm would drop or act on, and their names in a project.
const renamed: Record<string, string> = { gitignore: '.gitignore', 'env.example': '.env.example' }

export function init(argv: string[]) {
  const [dir = '.', ...extra] = argv
  if (extra.length || dir.startsWith('-')) throw new Error('Usage: vibereel init [directory]')
  const dest = path.resolve(dir)
  const template = fileURLToPath(new URL('../templates/project/', import.meta.url))
  const files = readdirSync(template, { recursive: true, withFileTypes: true }).filter((f) => f.isFile())
    .map((f) => path.relative(template, path.join(f.parentPath, f.name)))
  const target = (file: string) => path.join(dest, path.dirname(file), renamed[path.basename(file)] ?? path.basename(file))
  const taken = files.map(target).filter((f) => existsSync(f))
  if (taken.length) throw new Error(`${dest} already has ${taken.map((f) => path.relative(dest, f)).join(', ')}. Choose a new directory.`)
  for (const file of files) cpSync(path.join(template, file), target(file))
  for (const empty of ['assets']) mkdirSync(path.join(dest, empty), { recursive: true })
  const pkg = path.join(dest, 'package.json')
  const name = path.basename(dest).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'vibereel-project'
  writeFileSync(pkg, readFileSync(pkg, 'utf8').replace('"vibereel-project"', JSON.stringify(name)))
  console.log(`Created ${dest}. Then, in it: pnpm install, pnpm vibereel voice --draft, pnpm vibereel render --preview (see README.md).`)
  console.log(`The skills pnpm install puts in ${dest} load when an agent starts there; the MCPs come with the vibereel plugin.`)
}
