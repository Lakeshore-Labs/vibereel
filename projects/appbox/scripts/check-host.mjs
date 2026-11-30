import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { fileURLToPath } from 'node:url'

const server = await createServer({
  configFile: fileURLToPath(new URL('../host/vite.config.ts', import.meta.url)),
  server: { port: 0, strictPort: false },
})
await server.listen()
try {
  const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL })
  try {
    const page = await browser.newPage()
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    await page.goto(new URL('?page=tray', server.resolvedUrls.local[0]).href)
    await page.getByText(/refund|Meridian|Hiring|Expenses/i).first().waitFor()
    assert.deepEqual(errors, [])
  } finally {
    await browser.close()
  }
} finally {
  await server.close()
}
