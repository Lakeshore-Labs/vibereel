// What a command needs installed, checked by the command that needs it. A missing one stops the command with its
// one-line fix; nothing falls back to something else.
import { spawnSync } from 'node:child_process'
import { chromium, type Browser, type LaunchOptions } from 'playwright'
import { messageOf } from './load'

const chrome = 'Google Chrome is not installed: install it from google.com/chrome, or run `pnpm exec playwright install chrome`.'
export const playwrightFfmpeg = "Playwright's FFmpeg is not installed: run `pnpm exec playwright install ffmpeg`."
export const draftNeedsMac = 'draft voice needs macOS `say`; set ELEVENLABS_API_KEY to voice for real.'
export const missingTool = (tool: string) => `${tool} is not on PATH: install FFmpeg, which includes ffmpeg and ffprobe (macOS: \`brew install ffmpeg\`).`

// Google Chrome through Playwright: the recorder's, sign-in's and review sheets' browser.
export async function launchChrome(options: LaunchOptions = {}): Promise<Browser> {
  try {
    return await chromium.launch({ ...options, channel: 'chrome' })
  } catch (error) {
    if (/distribution 'chrome' is not found|Executable doesn't exist/u.test(messageOf(error))) throw new Error(chrome, { cause: error })
    throw error
  }
}

// FFmpeg's tools on PATH (not Playwright's or Remotion's own builds, which do not include them).
const found = new Set<string>()
export function needTools(...tools: ('ffmpeg' | 'ffprobe')[]) {
  for (const tool of tools) {
    if (found.has(tool)) continue
    if (spawnSync(tool, ['-version'], { stdio: 'ignore' }).error) throw new Error(missingTool(tool))
    found.add(tool)
  }
}
