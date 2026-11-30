export default async ({ page, origin, wait }) => {
  await page.goto(origin + '/?page=tray')
  await wait(9000)
}
