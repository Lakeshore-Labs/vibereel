export const viewport = { width: 390, height: 844 }

export default async ({ page, origin, click, wait }) => {
  await page.goto(origin + '/?story=before')
  await wait(2800)
  await click(page.getByRole('navigation', { name: 'Dock' }).getByRole('button', { name: 'Incidents' }))
  await wait(4500)
}
