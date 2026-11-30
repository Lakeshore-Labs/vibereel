// Refunds lands on Meridian's desktop as the coder finishes: the dock, an icon, a live card; then it opens.
export default async ({ page, origin, click, wait }) => {
  await page.goto(origin + '/?story=land')
  await wait(4200)
  await click(page.getByRole('button', { name: 'Open Refunds' }))
  await wait(3000)
}
