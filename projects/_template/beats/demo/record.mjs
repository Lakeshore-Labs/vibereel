export default async ({ page, origin, wait, mark }) => {
  await page.goto(origin)
  await wait(700)
  mark('page-ready')
  await wait(1000)
}
