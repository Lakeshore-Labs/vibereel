export default async ({ page, origin, click, wait }) => {
  await page.goto(origin + '/?page=tray&chat=acme')
  await wait(4000)
  await click(page.getByRole('button', { name: 'Approve', exact: true }))
  await wait(3000)
}
