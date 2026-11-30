export default async ({ page, origin, wait }) => {
  await page.goto(origin + '/?page=refunds')
  await wait(8000)
}
