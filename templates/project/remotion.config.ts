import { getChromeExecutable } from '@lakeshore-labs/video-vibe/browser'
import { Config } from '@remotion/cli/config'

Config.setEntryPoint('remotion.ts')
// Videos read what the tools generate (.video-vibe/captures, .video-vibe/tts) with staticFile(); assets/ are imported.
Config.setPublicDir('.video-vibe')
Config.overrideWebpackConfig((c) => ({
  ...c,
  // video-vibe.config.yaml and narration.yaml are imported as text and parsed with `yaml`.
  module: { ...c.module, rules: [...(c.module?.rules ?? []), { test: /\.ya?ml$/, type: 'asset/source' }] },
  // components.json's @/ alias, for shadcn and snapcn components: Remotion's bundler does not read tsconfig paths.
  resolve: { ...c.resolve, alias: { ...c.resolve?.alias, '@': process.cwd() } },
}))

const chrome = getChromeExecutable()
if (chrome) Config.setBrowserExecutable(chrome)
