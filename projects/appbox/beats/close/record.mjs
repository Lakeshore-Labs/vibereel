// Builder's Export: the app becomes a repository on the org's git host, then the same code in an editor.
export default async ({ page, origin, click, wait, mark }) => {
  await page.goto(origin + '/?page=builder')
  await wait(2000)
  await click(page.getByRole('button', { name: 'Export' }).first())
  await wait(3600) // the checkout is stamped and pushed, then the repository page
  mark('repository')
  await page.mouse.move(820, 560)
  for (let i = 0; i < 6; i++) { await page.mouse.wheel(0, 110); await wait(120) }
  await wait(900)
  for (let i = 0; i < 6; i++) { await page.mouse.wheel(0, -110); await wait(90) }
  await wait(500)
  await click(page.getByRole('button', { name: 'Code', exact: true }))
  await wait(1300)
  await click(page.getByRole('menuitem', { name: 'Open in editor' }))
  mark('editor')
  await wait(1800)
  await click(page.getByRole('button', { name: 'refund.tsx', exact: true }))
  await wait(1500)
  await click(page.getByRole('button', { name: 'components', exact: true }))
  await wait(500)
  await click(page.getByRole('button', { name: 'risk-card.tsx', exact: true }))
  await wait(1500)
  await click(page.getByRole('button', { name: 'approve_refund.go', exact: true }))
  await wait(2000)
}
