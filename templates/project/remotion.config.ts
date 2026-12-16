import { availableParallelism } from 'node:os'
import { Config } from '@remotion/cli/config'
import { parse } from 'yaml'

Config.setEntryPoint('remotion.ts')
// Videos read what the tools generate (.vibereel/captures, .vibereel/tts) with staticFile(); assets/ are imported.
Config.setPublicDir('.vibereel')
// Remotion's default is half the cores, which can stall the computer and is often slower: see what is fastest for this
// film with `pnpm exec remotion benchmark`.
Config.setConcurrency(Math.min(3, availableParallelism()))
Config.overrideWebpackConfig((c) => ({
  ...c,
  // vibereel.config.yaml and narration.yaml are imported as data (webpack's JSON modules, parsed as YAML), so a video
  // bundles only the values it reads.
  module: { ...c.module, rules: [...(c.module?.rules ?? []), { test: /\.ya?ml$/, type: 'json', parser: { parse } }] },
  // components.json's @/ alias, for shadcn and snapcn components: Remotion's bundler does not read tsconfig paths.
  resolve: { ...c.resolve, alias: { ...c.resolve?.alias, '@': process.cwd() } },
}))
