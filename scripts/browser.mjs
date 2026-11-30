import { accessSync, constants } from 'node:fs'
import { delimiter, join } from 'node:path'
import { homedir } from 'node:os'

// A Node-side setting shared by Playwright and the Remotion CLI.
export function getChromeExecutable() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH
  let paths
  if (process.platform === 'darwin') {
    const chrome = 'Google Chrome.app/Contents/MacOS/Google Chrome'
    paths = [join('/Applications', chrome), join(homedir(), 'Applications', chrome)]
  } else if (process.platform === 'win32') {
    paths = [process.env.PROGRAMFILES, process.env['PROGRAMFILES(X86)'], process.env.LOCALAPPDATA]
      .filter(Boolean).map(dir => join(dir, 'Google', 'Chrome', 'Application', 'chrome.exe'))
  } else {
    const dirs = (process.env.PATH ?? '').split(delimiter).filter(Boolean)
    paths = ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser']
      .flatMap(name => dirs.map(dir => join(dir, name)))
  }
  return paths.find(file => {
    try { accessSync(file, constants.X_OK); return true } catch { return false }
  })
}

export function getPlaywrightBrowserOptions() {
  if (!process.env.CHROME_PATH && process.env.CHROME_CHANNEL) return { channel: process.env.CHROME_CHANNEL }
  return { executablePath: getChromeExecutable() }
}
