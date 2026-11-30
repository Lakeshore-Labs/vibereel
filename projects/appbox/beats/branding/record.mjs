// White labelling: Organization > Branding, its sections with the live preview, then another brand kit
// applied re-skins the whole OS: Meridian becomes Northwind Freight, ending on its whole desktop and an app.
export default async ({ page, origin, click, wait, mark }) => {
  await page.goto(origin + '/?story=before&show=organization')
  await wait(1800)
  await click(page.getByRole('tab', { name: 'Branding' }))
  mark('identity')
  await wait(2200) // name and logo, alone
  for (const s of ['Domain', 'Colours', 'Sign-in page', 'Email']) {
    mark(s)
    await click(page.getByRole('button', { name: s, exact: true }))
    await wait(s === 'Domain' ? 2200 : 1500)
  }
  await click(page.getByRole('button', { name: 'Identity', exact: true }))
  await wait(1000)
  mark('apply')
  await click(page.getByRole('button', { name: 'Apply Northwind Freight' }))
  await wait(2200)
  for (const p of ['Sign-in', 'Email', 'Desktop']) {
    await click(page.getByRole('tab', { name: p, exact: true }))
    await wait(1500)
  }
  // the whole desktop, re-skinned, then an app in it
  mark('desktop')
  await click(page.getByRole('button', { name: 'Close Organization' }))
  await wait(2200)
  mark('app')
  await click(page.getByRole('button', { name: 'Open Incidents' }))
  await wait(3000)
}
