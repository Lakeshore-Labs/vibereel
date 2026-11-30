export default async ({ page, origin, click, wait }) => {
  await page.goto(origin + '/?page=applications&share=1')
  await wait(2500)
  const product = page.getByRole('switch', { name: 'Publish as a product' })
  await product.scrollIntoViewIfNeeded()
  await wait(800)
  if ((await product.getAttribute('aria-checked')) !== 'true') await click(product)
  await wait(3000)
}
