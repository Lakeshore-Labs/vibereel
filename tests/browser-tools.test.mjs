import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { stripTypeScriptTypes } from 'node:module'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'
import { chromium } from 'playwright'
import { getPlaywrightBrowserOptions } from '../scripts/browser.mjs'

const cli = fileURLToPath(new URL('../scripts/cli.mjs', import.meta.url))
const run = promisify(execFile)

test('login saves a film-owned flow and explore reuses the state', async t => {
  const dir = mkdtempSync(path.join(tmpdir(), 'video-vibe-login-'))
  t.after(() => rmSync(dir, { force: true, recursive: true }))
  const server = createServer((req, res) => {
    res.setHeader('Content-Type', 'text/html')
    res.end(req.headers.cookie?.includes('session=fixture') ? '<button>Open receipts</button>' : '<button>Sign in</button>')
  })
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  t.after(() => server.close())
  const url = 'http://127.0.0.1:' + server.address().port
  writeFileSync(path.join(dir, 'flow.mjs'), `export default async ({ page, context, user, password, url }) => {
    if (user !== 'editor@example.com' || password !== 'fixture') throw new Error('Missing login inputs')
    await page.getByRole('button', { name: 'Sign in' }).waitFor()
    await context.addCookies([{ url, name: 'session', value: password }])
  }`)
  const login = await run(process.execPath, [cli, 'login', url, '--user', 'editor@example.com', '--persona', 'editor', '--flow', 'flow.mjs', '--pw-env', 'TEST_LOGIN_PASSWORD', '--project', dir], {
    env: { ...process.env, TEST_LOGIN_PASSWORD: 'fixture' },
  })
  assert.doesNotMatch(login.stdout + login.stderr, /\bfixture\b/)
  const state = path.join(dir, 'auth/editor.json')
  if (process.platform !== 'win32') assert.equal(statSync(state).mode & 0o777, 0o600)
  const explore = await run(process.execPath, [cli, 'explore', url, '--state', state])
  assert.match(explore.stdout, /button "Open receipts"/)
})

test('brand fonts load the configured face, reuse requests and report misspellings', async t => {
  const browser = await chromium.launch(getPlaywrightBrowserOptions())
  t.after(() => browser.close())
  const page = await browser.newPage()
  const requested = []
  await page.route('https://fonts.googleapis.com/**', route => {
    const spec = new URL(route.request().url()).searchParams.get('family')
    requested.push(spec)
    const known = spec.startsWith('Review Fixture:')
    return route.fulfill({ status: known ? 200 : 404, contentType: 'text/css',
      body: known ? '@font-face{font-family:"Review Fixture";src:local("Arial"),local("Liberation Sans"),local("DejaVu Sans")}' : '' })
  })
  const source = stripTypeScriptTypes(readFileSync(new URL('../src/brand-font-loader.ts', import.meta.url), 'utf8'))
  const module = 'data:text/javascript;base64,' + Buffer.from(source).toString('base64')
  const result = await page.evaluate(async url => {
    const { brandFamilies, loadBrandFont } = await import(url)
    const system = brandFamilies('system-ui', 'Arial, sans-serif')
    const names = brandFamilies('"Review Fixture"', 'Review Fixture')
    await Promise.all([...names, ...names].map(loadBrandFont))
    const status = [...document.fonts][0].status
    try { await loadBrandFont('No Such Fixture Face') } catch (e) { return { status, system, names, message: e.message } }
  }, module)
  assert.equal(result.status, 'loaded')
  assert.deepEqual(result.system, [])
  assert.deepEqual(result.names, ['Review Fixture'])
  assert.match(result.message, /No Such Fixture Face/)
  assert.equal(requested.length, 2)
})
