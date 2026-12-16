// What a command needs installed, checked by the command that needs it. A missing one stops the command with its
// one-line fix; nothing falls back to something else.
import { spawn, spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir, userInfo } from 'node:os'
import path from 'node:path'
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

// Where Google Chrome installs, as Playwright's `channel: 'chrome'` looks for it.
const chromePaths: Partial<Record<NodeJS.Platform, string[]>> = {
  darwin: ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'],
  linux: ['/opt/google/chrome/chrome'],
  win32: [process.env.LOCALAPPDATA, process.env.PROGRAMFILES, process.env['PROGRAMFILES(X86)']].flatMap((dir) => dir ? [path.join(dir, 'Google/Chrome/Application/chrome.exe')] : []),
}

// The recorder's Chrome: one visible browser, opened by the first command that records and used again by the next ones,
// until the person closes it. Closing the returned Browser only disconnects from it. Takes run in contexts of their own,
// so nothing of a sign-in stays in its profile. Chrome writes the port it chose to DevToolsActivePort there.
// HEADLESS=1 launches a hidden one for this command only.
export async function openChrome(): Promise<Browser> {
  // Without sRGB, a visible window films colours converted to the display's profile.
  const look = ['--force-device-scale-factor=2', '--force-color-profile=srgb']
  if (process.env.HEADLESS) return launchChrome({ args: look })
  const profile = path.join(tmpdir(), `vibereel-chrome-${userInfo().uid}`)
  const portFile = path.join(profile, 'DevToolsActivePort')
  const connect = async () => {
    let port: string | undefined
    try { port = readFileSync(portFile, 'utf8').split('\n')[0] } catch { return undefined }
    return port ? chromium.connectOverCDP(`http://127.0.0.1:${port}`, { timeout: 5000 }).catch(() => undefined) : undefined
  }
  const open = await connect()
  if (open) return open
  mkdirSync(profile, { recursive: true, mode: 0o700 })
  rmSync(portFile, { force: true })
  const app = chromePaths[process.platform]?.find((file) => existsSync(file))
  if (!app) throw new Error(chrome)
  const child = spawn(app, [...look, '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--no-default-browser-check', 'about:blank'], { detached: true, stdio: 'ignore' })
  child.unref()
  for (let tries = 0; tries < 60; tries++) {
    await new Promise((resolve) => setTimeout(resolve, 250))
    const started = await connect()
    if (started) return started
  }
  throw new Error('Google Chrome did not start for recording. Close any Chrome that vibereel opened and run this again, or set HEADLESS=1.')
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
