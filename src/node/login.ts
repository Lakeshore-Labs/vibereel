// `vibereel login <name> [url]`: a sign-in for recordings that say `auth: <name>`. Playwright's codegen opens Google
// Chrome (the recorder's browser) at the url; the person signs in (SSO included) and closes the window, and codegen
// saves the session's storageState to .auth/<name>.json, outside the Remotion public dir so it never reaches a bundle.
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import { authDir } from '../artifacts'
import { configSchema } from '../config'
import { projectId, readConfig } from './load'
import { launchChrome } from './prereq'

export async function login(args: string[]) {
  const [name, url, ...extra] = args
  if (!name || extra.length || name.startsWith('-')) throw new Error('Usage: vibereel login <name> [url]')
  // The url resolves like a recording's: against HOST_ORIGIN, then the config's defaults.baseUrl ($APP_ORIGIN).
  const base = process.env.HOST_ORIGIN || (existsSync('vibereel.config.yaml') ? readConfig() : configSchema.parse({})).defaults.baseUrl
  if (!url && !base) throw new Error('Give a url, or set APP_ORIGIN in .env and defaults.baseUrl: $APP_ORIGIN in vibereel.config.yaml.')
  // codegen opens Google Chrome too: check it is there first, for the fix rather than codegen's error.
  await (await launchChrome()).close()
  const file = path.join(authDir, `${projectId(name, 'sign-in')}.json`)
  mkdirSync(authDir, { recursive: true })
  const cli = path.join(path.dirname(createRequire(import.meta.url).resolve('playwright/package.json')), 'cli.js')
  console.log(`Sign in, then close the browser window: the session is saved to ${file}.`)
  const run = spawnSync(process.execPath, [cli, 'codegen', '--channel=chrome', `--save-storage=${file}`, new URL(url ?? '', base).href], { stdio: 'inherit' })
  if (run.status !== 0 || !existsSync(file)) throw new Error(`No sign-in saved to ${file}.`)
  console.log(`Saved ${file}. Recordings use it with auth: ${name}`)
}
