// The board's live player (src/board-player.tsx), bundled with the project's own Remotion: its remotion.config.ts
// (loaded by Remotion's CLI, as `remotion studio` loads it), its entry point and public dir, and Remotion's webpack
// config (BundlerInternals.webpackConfig, which `bundle()` and Studio use) with the player page as the entry in place of
// Remotion's render entry. Webpack watches, so the player follows the project's files. Everything it writes (the bundle,
// webpack's cache) is under the system's temp dir: the project is only read.
import { createHash } from 'node:crypto'
import { cpSync, existsSync, mkdtempSync, rmSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

type Stats = { hash?: string; hasErrors: () => boolean; toJson: (o: unknown) => { errors?: { message: string }[] } }
type Watching = { close: (done: () => void) => void }
type Compiler = { watch: (o: object, done: (error: Error | null, stats?: Stats) => void) => Watching }
type WebpackConfig = Record<string, unknown> & { output?: Record<string, unknown>; optimization?: Record<string, unknown>; resolve?: { alias?: Record<string, string> } }

// `build(version)` is the folder of one finished build: each build is copied out of webpack's output when it finishes, so
// a page always loads one whole build, never one webpack is writing over.
export type Player = { build: (version: string) => string | undefined; publicDir: string; staticFiles: (base: string) => { name: string }[]; stop: () => void }

export function startPlayer(project: string, on: { built: (version: string) => void; failed: (message: string) => void }): Player | undefined {
  const req = createRequire(path.join(project, 'package.json'))
  let cli: { CliInternals: { loadConfig: (root: string) => Promise<unknown> } }
  type Override = (c: WebpackConfig, o?: unknown) => WebpackConfig | Promise<WebpackConfig>
  let config: { ConfigInternals: { getEntryPoint: () => string | null; getWebpackOverrideFn: () => Override; getBundlerOverrideFn: () => Override } }
  let options: { BrowserSafeApis: { options: { publicDirOption: { getValue: (o: { commandLine: object }) => { value: string | null } } } } }
  let bundler: {
    BundlerInternals: {
      webpackConfig: (o: Record<string, unknown>) => Promise<[string, WebpackConfig]>
      readRecursively: (o: { folder: string; startPath: string; staticHash: string; limit: number }) => { name: string }[]
    }
    webpack: (c: WebpackConfig) => Compiler
  }
  try {
    cli = req('@remotion/cli') as typeof cli
    config = req('@remotion/cli/config') as typeof config
    bundler = req('@remotion/bundler') as typeof bundler
    // Remotion's options, as the CLI reads them (the public dir set in the config).
    options = createRequire(req.resolve('@remotion/cli'))('@remotion/renderer/client') as typeof options
  } catch {
    on.failed('No Remotion in this project (pnpm install).')
    return undefined
  }
  const root = mkdtempSync(path.join(tmpdir(), 'vibereel-player-'))
  const out = path.join(root, 'webpack')
  const builds: string[] = []
  const cache = path.join(tmpdir(), 'vibereel-board-cache', createHash('md5').update(project).digest('hex').slice(0, 12))
  const publicDir = { value: path.join(project, 'public') }
  let watching: Watching | undefined
  const state = { stopped: false }

  void (async () => {
    await cli.CliInternals.loadConfig(project)
    const { ConfigInternals } = config
    publicDir.value = path.resolve(project, options.BrowserSafeApis.options.publicDirOption.getValue({ commandLine: {} }).value ?? 'public')
    const override = ConfigInternals.getWebpackOverrideFn()
    const [, conf] = await bundler.BundlerInternals.webpackConfig({
      entry: fileURLToPath(new URL('./board-player.js', import.meta.url)),
      userDefinedComponent: path.resolve(project, ConfigInternals.getEntryPoint() ?? 'remotion.ts'),
      outDir: out,
      environment: 'production',
      bundlerOverride: ConfigInternals.getBundlerOverrideFn(),
      webpackOverride: async (given: WebpackConfig) => {
        const c = await override(given)
        return {
          ...c,
          // Fast to build: the page is local, not shipped.
          optimization: { ...c.optimization, minimize: false },
          // Chunks load from beside bundle.js, the build's own folder.
          output: { ...c.output, publicPath: 'auto' },
          // One react-dom, the project's, for @remotion/player too.
          resolve: { ...c.resolve, alias: { ...c.resolve?.alias, 'react-dom$': req.resolve('react-dom') } },
        }
      },
      enableCaching: false,
      remotionRoot: project,
      poll: null,
      extraPlugins: [],
    })
    if (state.stopped) return
    conf.cache = { type: 'filesystem', cacheDirectory: cache }
    watching = bundler.webpack(conf).watch({}, (error, stats) => {
      const errors = error ? [error.message] : stats?.hasErrors() ? (stats.toJson({ all: false, errors: true }).errors ?? []).map((e) => e.message) : []
      if (errors.length) {
        on.failed(errors[0]?.split('\n')[0] ?? 'The player did not build.')
        return
      }
      const version = stats?.hash ?? String(Date.now())
      if (!builds.includes(version)) {
        cpSync(out, path.join(root, version), { recursive: true })
        builds.push(version)
        // The last two builds: pages still on the previous one finish loading it.
        for (const old of builds.splice(0, Math.max(0, builds.length - 2))) rmSync(path.join(root, old), { recursive: true, force: true })
      }
      on.built(version)
    })
  })().catch((error: unknown) => { on.failed(error instanceof Error ? error.message : String(error)) })

  return {
    build: (version) => (/^\w+$/u.test(version) && builds.includes(version) ? path.join(root, version) : undefined),
    get publicDir() { return publicDir.value },
    // The public dir's files, as Studio lists them for getStaticFiles() (vibereel's films look for their takes there).
    staticFiles: (base) => existsSync(publicDir.value)
      ? bundler.BundlerInternals.readRecursively({ folder: '.', startPath: publicDir.value, staticHash: base, limit: 10000 }).map((f) => ({ ...f, name: f.name.split(path.sep).join('/') }))
      : [],
    stop: () => {
      state.stopped = true
      watching?.close(() => undefined)
      rmSync(root, { recursive: true, force: true })
    },
  }
}
