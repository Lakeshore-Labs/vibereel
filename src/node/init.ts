// `vibereel init [dir]`: a project's skeleton (docs/design.md section 10), copied from templates/project: the config,
// the Remotion entry and config, components.json, .gitignore, .env.example, an example video that renders with nothing
// set up (a title, and a React component in components/ filmed with Live), an example recording of your own app, and the
// assets/ directory, and the film pipeline's Codex roles (.codex/agents/<role>.toml, docs/pipeline.md). It never
// overwrites a file. `init --agents [dir]` (re)writes only the Codex roles, for a project made before them or after an
// upgrade. `init --pro [dir]` points components.json's @snapcn registry at snapcn Pro, sending SNAPCN_API_KEY (from the
// environment or the project's .env) as a bearer token, so Pro components install like free ones; a new project gets
// it when the key is already in the environment. Without a key it stays the free registry: with the header, shadcn
// refuses every install, free ones too, until the variable is set. The MCP servers and the Claude Code roles (agents/)
// come with the vibereel plugin, not the project.
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { codexRole, roles } from './roles'

// Template files whose names npm would drop or act on, and their names in a project.
const renamed: Record<string, string> = { gitignore: '.gitignore', 'env.example': '.env.example' }

const codexRoles = (dest: string) => roles.map((role) => ({ file: path.join(dest, '.codex', 'agents', `${role.name}.toml`), text: codexRole(role) }))

function writeRoles(files: { file: string, text: string }[]) {
  for (const { file, text } of files) {
    mkdirSync(path.dirname(file), { recursive: true })
    writeFileSync(file, text)
  }
}

const free = 'https://snapcn.dev/r/{name}.json'
const pro = { url: free, headers: { Authorization: 'Bearer ${SNAPCN_API_KEY}' } }

/** SNAPCN_API_KEY from the environment, or the project's .env. */
function snapcnKey(dest: string) {
  if (process.env.SNAPCN_API_KEY) return true
  const env = path.join(dest, '.env')
  return existsSync(env) && /^\s*SNAPCN_API_KEY\s*=\s*\S/m.test(readFileSync(env, 'utf8'))
}

function setSnapcnPro(dest: string) {
  const file = path.join(dest, 'components.json')
  const json = JSON.parse(readFileSync(file, 'utf8')) as { registries?: Record<string, unknown> }
  json.registries = { ...json.registries, '@snapcn': pro }
  writeFileSync(file, `${JSON.stringify(json, null, 2)}\n`)
}

export function init(argv: string[]) {
  const agents = argv.includes('--agents')
  const usePro = argv.includes('--pro')
  const [dir = '.', ...extra] = argv.filter((a) => a !== '--agents' && a !== '--pro')
  if (extra.length || dir.startsWith('-') || (agents && usePro)) throw new Error('Usage: vibereel init [directory] | vibereel init --agents [directory] | vibereel init --pro [directory]')
  const dest = path.resolve(dir)
  if (usePro) {
    if (!existsSync(path.join(dest, 'components.json'))) throw new Error(`${dest} has no components.json: run vibereel init there first.`)
    if (!snapcnKey(dest)) throw new Error(`SNAPCN_API_KEY is not set: put your snapcn Pro key (https://snapcn.dev/account) in ${path.join(dest, '.env')}, then run this again.`)
    setSnapcnPro(dest)
    console.log('components.json now installs snapcn Pro components with SNAPCN_API_KEY from .env (npx shadcn@4.23.1 add @snapcn/<name>).')
    return
  }
  if (agents) {
    if (!existsSync(path.join(dest, 'vibereel.config.yaml'))) throw new Error(`${dest} is not a vibereel project (no vibereel.config.yaml).`)
    writeRoles(codexRoles(dest))
    console.log(`Wrote the film roles for Codex to ${path.join(dest, '.codex', 'agents')}: ${roles.map((r) => r.name).join(', ')}. Codex loads them in a new session, in a trusted project.`)
    return
  }
  const template = fileURLToPath(new URL('../templates/project/', import.meta.url))
  const files = readdirSync(template, { recursive: true, withFileTypes: true }).filter((f) => f.isFile())
    .map((f) => path.relative(template, path.join(f.parentPath, f.name)))
  const target = (file: string) => path.join(dest, path.dirname(file), renamed[path.basename(file)] ?? path.basename(file))
  const roleFiles = codexRoles(dest)
  const taken = [...files.map(target), ...roleFiles.map((r) => r.file)].filter((f) => existsSync(f))
  if (taken.length) throw new Error(`${dest} already has ${taken.map((f) => path.relative(dest, f)).join(', ')}. Choose a new directory.`)
  for (const file of files) cpSync(path.join(template, file), target(file))
  writeRoles(roleFiles)
  for (const empty of ['assets']) mkdirSync(path.join(dest, empty), { recursive: true })
  const pkg = path.join(dest, 'package.json')
  const name = path.basename(dest).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'vibereel-project'
  writeFileSync(pkg, readFileSync(pkg, 'utf8').replace('"vibereel-project"', JSON.stringify(name)))
  if (process.env.SNAPCN_API_KEY) {
    setSnapcnPro(dest)
    console.log('SNAPCN_API_KEY is set: components.json installs snapcn Pro components with it. Put the key in .env as well.')
  }
  console.log(`Created ${dest}. Then, in it: pnpm install, pnpm vibereel voice --draft, pnpm vibereel render --preview (see README.md).`)
  console.log(`The skills pnpm install puts in ${dest} load when an agent starts there; the MCPs come with the vibereel plugin.`)
}
