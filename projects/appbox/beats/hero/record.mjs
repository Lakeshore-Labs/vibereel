// The site's hero loop (src/Hero.tsx): one desktop, four organizations, each in its own shell, one moment each, marked.
export default async ({ page, origin, click, wait, mark }) => {
  // Larkspur Health: the Scheduling Desk, acting as an approver, stops to ask before an after-hours MRI; approved.
  await page.goto(origin + '/?brand=larkspur&show=tray&chat=acme')
  mark('assistant')
  await wait(3500)
  await click(page.getByRole('button', { name: 'Approve', exact: true }))
  await wait(2500)

  // Tidewell Energy: a request to the Builder for Outages, long enough to read; its window closed before the app lands
  // on the desktop.
  await page.goto(origin + '/?brand=tidewell&story=land&cards=none&landAt=7,3&show=tray&chat=setup')
  mark('app')
  await wait(3000)
  await click(page.getByRole('button', { name: 'Close Assistant' }))
  await wait(3000)

  // Fernhill Provisions: its people, its teams (Purchasing, Sales, Logistics) and the roles on Orders.
  // The page zoomed, so the roles on Orders read at the hero's size.
  await page.goto(origin + '/?brand=fernhill&show=organization')
  await page.evaluate(() => { document.documentElement.style.zoom = '1.5' })
  mark('organization')
  await wait(1200)
  for (const tab of ['Teams', 'Roles']) {
    await click(page.getByRole('tab', { name: tab }))
    await wait(1200)
  }
  await wait(1500)

  // Juniper Ridge Schools: its own sign-in, on its desktop, through its own identity provider.
  await page.goto(origin + '/?brand=juniper&show=signin')
  mark('signin')
  await wait(1200)
  await click(page.getByRole('button', { name: /Sign in with Juniper Ridge Schools SSO/ }))
  await wait(3500)
}
