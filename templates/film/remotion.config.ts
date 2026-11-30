import { getChromeExecutable } from '@lakeshore-labs/video-vibe/browser'
import { Config } from '@remotion/cli/config'

Config.setEntryPoint('./src/index.ts')

const chrome = getChromeExecutable()
if (chrome) Config.setBrowserExecutable(chrome)
