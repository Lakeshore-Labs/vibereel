// Meridian's desktop of the apps it runs: live cards ticking, then Incidents and Hiring open over it.
export default async ({ page, origin, click, wait, mark }) => {
  await page.goto(origin + '/?story=before')
  mark('desktop')
  await wait(3000)
  mark('incidents')
  await click(page.getByRole('button', { name: 'Open Incidents' }))
  await wait(2800)
  mark('hiring')
  await click(page.getByRole('navigation', { name: 'Dock' }).getByRole('button', { name: 'Hiring' }))
  await wait(3500)
}
