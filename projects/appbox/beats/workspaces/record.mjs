// A workspace for each job: Finance, swiped to Ops and Launch; the overview of every window and workspace;
// then a live card from Incidents placed on Launch's grid.
export default async ({ page, origin, click, wait, mark }) => {
  await page.goto(origin + '/?story=workspaces')
  await wait(2000)
  // A swipe: the row of workspaces scrolled a page, as a trackpad's two fingers do; it snaps and shows the next.
  const swipe = () => page.evaluate(() => { const row = document.querySelector('[data-row]'); row.scrollBy({ left: row.clientWidth, behavior: 'smooth' }) })
  mark('swipe')
  await swipe()
  await wait(1800)
  await swipe()
  await wait(1800)
  mark('overview')
  await page.mouse.move(960, 1060)
  for (let i = 0; i < 4; i++) { await page.mouse.wheel(0, 40); await page.waitForTimeout(16) }
  await wait(3200)
  await page.keyboard.press('Escape')
  await wait(900)
  mark('card')
  await click(page.getByRole('button', { name: 'Control Center' }).first())
  await wait(700)
  await click(page.getByRole('button', { name: 'Edit desktop' }))
  await wait(600)
  await click(page.getByRole('button', { name: 'Add card' }))
  await wait(800)
  await click(page.getByRole('button', { name: 'Add Open incidents card' }))
  await wait(1200)
  await click(page.getByRole('button', { name: 'Done' }))
  await wait(2200)
}
