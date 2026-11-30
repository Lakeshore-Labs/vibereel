export default async ({ page, origin, wait }) => {
  await page.goto(origin + '/?page=mcp')
  await wait(9000)
}
