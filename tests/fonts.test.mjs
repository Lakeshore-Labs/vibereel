import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'
import { test } from 'node:test'
import { chromium } from 'playwright'

test('brand fonts load the configured face, reuse requests and report misspellings', async t => {
  const browser = await chromium.launch({ channel: 'chrome' })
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
