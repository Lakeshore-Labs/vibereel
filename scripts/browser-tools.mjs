import { mkdirSync, mkdtempSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { createInterface } from 'node:readline/promises'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { parseArgs } from 'node:util'
import { chromium } from 'playwright'
import { getPlaywrightBrowserOptions } from './browser.mjs'
import { projectId } from './project-paths.mjs'

export async function browserTool(command) {
  const login = command === 'login'
  const { positionals, values } = parseArgs({ allowPositionals: true, options: login ? {
    project: { type: 'string', default: '.' }, persona: { type: 'string' }, user: { type: 'string' },
    flow: { type: 'string' }, 'pw-env': { type: 'string' },
  } : { state: { type: 'string' } } })
  const [url] = positionals
  if (positionals.length !== 1 || !URL.canParse(url) || !['http:', 'https:'].includes(new URL(url).protocol)) throw new Error(`Usage: video-vibe ${login ? 'login <url> --user <name> [--persona id] [--flow login.mjs --pw-env VAR] [--project dir]' : 'explore <url> [--state auth/persona.json]'}`)
  let persona, flow, password
  if (login) {
    if (!values.user?.trim()) throw new Error('Supply --user <name> for the session. Use --persona <id> to choose its filename.')
    persona = projectId(values.persona ?? values.user, 'persona (use --persona for an email login)')
    if (values['pw-env']) {
      if (!values.flow) throw new Error('--pw-env requires a project --flow script that knows where to enter the password')
      password = process.env[values['pw-env']]
      if (!password) throw new Error(`Set ${values['pw-env']} before running the login flow`)
    }
    if (values.flow) {
      flow = (await import(pathToFileURL(path.resolve(values.project, values.flow)).href)).default
      if (typeof flow !== 'function') throw new Error('Your login flow must export a default async function')
    } else if (!process.stdin.isTTY) throw new Error('Interactive login needs a terminal. For unattended login, pass --flow <file>.')
  }

  const browser = await chromium.launch({ ...getPlaywrightBrowserOptions(), headless: login ? !!flow && !process.env.HEADED : !process.env.HEADED })
  try {
    const context = await browser.newContext(login ? {} : { storageState: values.state ?? process.env.PLAYWRIGHT_STORAGE_STATE })
    const page = await context.newPage()
    await page.goto(url, { waitUntil: 'domcontentloaded' })
    if (!login) {
      console.log(await page.locator('body').ariaSnapshot())
      return
    }
    if (flow) {
      await flow({ page, context, url, user: values.user, password })
    } else {
      const terminal = createInterface({ input: process.stdin, output: process.stdout })
      try { await terminal.question('Complete sign-in in Chrome, then press Enter to save the session. ') }
      finally { terminal.close() }
    }
    const dir = path.resolve(values.project, 'auth')
    const file = path.join(dir, persona + '.json')
    mkdirSync(dir, { recursive: true, mode: 0o700 })
    const temp = mkdtempSync(path.join(dir, '.login-'))
    try {
      writeFileSync(path.join(temp, 'state'), JSON.stringify(await context.storageState({ indexedDB: true })), { mode: 0o600 })
      renameSync(path.join(temp, 'state'), file)
    } finally { rmSync(temp, { recursive: true, force: true }) }
    console.log(`Saved ${file}`)
  } finally { await browser.close() }
}
