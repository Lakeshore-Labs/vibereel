// node scripts/stills.mjs [id ...]: a 4K still of each app stand-in (`pnpm host` running), opened as a
// window on the desktop, written to public/apps/<id>.png. No ids: all of them.
import { mkdirSync } from 'node:fs'
import path from 'node:path'
import { chromium } from 'playwright'

const all = ['refunds-app', 'incidents', 'dunning', 'hiring', 'catalog', 'expenses']
const ids = process.argv.length > 2 ? process.argv.slice(2) : all
const root = path.resolve(import.meta.dirname, '..')
const out = path.join(root, 'public', 'apps')
const origin = process.env.HOST_ORIGIN ?? 'http://127.0.0.1:8360'

mkdirSync(out, { recursive: true })
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL, executablePath: process.env.CHROME_PATH, args: ['--force-device-scale-factor=2'] }) // CHROME_CHANNEL=chrome: the installed Chrome; CHROME_PATH: another browser binary
const context = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 2 })
for (const id of ids) {
  const page = await context.newPage()
  await page.goto(`${origin}/?show=${id}`)
  await page.waitForTimeout(3000)
  await page.screenshot({ path: path.join(out, `${id}.png`) })
  await page.close()
  console.log(path.join(out, `${id}.png`))
}
await browser.close()
