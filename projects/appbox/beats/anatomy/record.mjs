// Refunds' anatomy in Builder's explorer, each part lit as it is named: a kind, an operation of each
// implementation (generated, SQL, Go, prompt, a connection's), a page, the workflow, the access rules.
export default async ({ page, origin, click, wait, mark }) => {
  await page.goto(origin + '/?page=builder')
  await wait(1200)
  const item = (name, o) => page.locator('aside').first().getByRole('button', { name, ...o })
  mark('kinds')
  await click(item(/^Kinds/))
  await wait(400)
  await click(item('Refund', { exact: true }).last())
  await wait(1700)
  mark('operations')
  for (const op of ['listRefunds', 'declineRefund', 'approveRefund', 'getRisk', 'issueRefund']) {
    await click(item(new RegExp(`^${op}`)))
    await wait(1250)
  }
  mark('pages')
  await click(item('Refunds', { exact: true }))
  await wait(1600)
  mark('workflows')
  await click(item(/^refund$/))
  await wait(1700)
  mark('access')
  await click(item(/^approver, requester/))
  await wait(2400)
}
