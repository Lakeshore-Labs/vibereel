// The browser entries (@lakeshore-labs/video-vibe and its parts, composition, style, film, timeline and theme
// subpaths) must run in a browser: bundled with esbuild for the browser platform, with every dependency, they may reach
// no Node built-in, and our own sources may not read process.env. The node entry is the control: the same check must
// catch it. (The type-level half: tsconfig.json checks the core without
// @types/node; pnpm typecheck.)
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { builtinModules } from 'node:module'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'

const root = fileURLToPath(new URL('../', import.meta.url))
const builtins = new Set([...builtinModules, ...builtinModules.map((m) => `node:${m}`)])

const browserEntries = ['src/core.ts', 'src/parts/index.ts', 'src/composition.tsx', 'src/style.ts', 'src/film.ts', 'src/timeline.ts', 'src/theme.ts']

const bundle = (entries) => build({
  entryPoints: entries, outdir: 'out', absWorkingDir: root, bundle: true, write: false, metafile: true, platform: 'browser', format: 'esm',
  jsx: 'automatic', logLevel: 'silent', define: { 'process.env.NODE_ENV': '"production"' },
}).then((result) => ({ result, errors: [] }), (error) => ({ result: undefined, errors: error.errors ?? [error] }))

test('the browser entries bundle for the browser without Node built-ins', { timeout: 120_000 }, async () => {
  const { result, errors } = await bundle(browserEntries)
  assert.deepEqual(errors.map((e) => e.text), [])
  const inputs = Object.keys(result.metafile.inputs)
  const imports = Object.values(result.metafile.inputs).flatMap((i) => i.imports.map((x) => x.path))
  assert.deepEqual(imports.filter((p) => builtins.has(p)), [])
  for (const forbidden of ['playwright', '@elevenlabs', 'src/node/', 'src/cli.ts']) assert.ok(!inputs.some((i) => i.includes(forbidden)), forbidden)
  const own = inputs.filter((i) => i.startsWith('src/'))
  for (const entry of browserEntries) assert.ok(own.includes(entry), entry)
  for (const file of own) assert.doesNotMatch(readFileSync(new URL(`../${file}`, import.meta.url), 'utf8'), /process\.(env|argv|cwd)/, file)
})

test('the same check catches the node entry', { timeout: 120_000 }, async () => {
  const { errors } = await bundle(['src/node.ts'])
  assert.ok(errors.some((e) => /node:|built-in|Could not resolve/.test(e.text)), 'the node entry must not bundle for the browser')
})
