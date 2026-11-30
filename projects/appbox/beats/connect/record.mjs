export default async ({ page, origin, click, wait }) => {
  await page.goto(origin + '/?page=connections&story=before')
  await wait(2000)
  for (const name of ['Linear', 'Sentry', 'Stripe']) {
    await click(page.getByText(name, { exact: true }).first())
    await wait(1100)
  }
  await click(page.getByRole('tab', { name: /^Apps/ }).or(page.getByText(/^Apps · /)).first())
  await wait(1500)
  await click(page.getByText('Browse the MCP Registry'))
  await wait(2500)
}
