export const viewport = { width: 390, height: 844 }

// The same workspaces on the phone: Finance held, swiped to Ops and Launch, then back to Finance; each its
// own page of cards and icons, below the notch.
export default async ({ page, origin, wait, mark }) => {
  await page.goto(origin + '/?story=workspaces')
  mark('finance')
  await wait(3200)
  const swipe = (pages) => page.evaluate((n) => { const row = document.querySelector('[data-row]'); row.scrollBy({ left: n * row.clientWidth, behavior: 'smooth' }) }, pages)
  mark('ops')
  await swipe(1)
  await wait(2000)
  mark('launch')
  await swipe(1)
  await wait(2000)
  mark('finance-again')
  await page.evaluate(() => document.querySelector('[data-row]').scrollTo({ left: 0, behavior: 'smooth' }))
  await wait(2800)
}
