import { Config } from '@remotion/cli/config'

// A beat's line is beats/<id>/vo.txt, imported as a string.
Config.overrideWebpackConfig((c) => ({
  ...c,
  module: { ...c.module, rules: [...(c.module?.rules ?? []), { test: /\.txt$/, type: 'asset/source' }] },
}))
