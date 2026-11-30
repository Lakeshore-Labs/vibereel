import brand from '../../brand.json' with { type: 'json' }

export default async ({ page, origin, click, type, wait, mark }) => {
  await page.goto(origin + '/?page=organization')
  await wait(1500)
  await click(page.getByRole('button', { name: 'Invite people' }))
  await wait(500)
  await type(page.getByRole('textbox', { name: 'Email' }), `ana.silva@${brand.domain}`)
  await click(page.getByRole('button', { name: /^editor/i }))
  await wait(400)
  await click(page.getByRole('button', { name: 'Send invitation' }))
  await wait(2200)
  await page.keyboard.press('Escape')
  await wait(600)
  for (const tab of ['Teams', 'Access']) {
    await click(page.getByRole('tab', { name: tab }))
    await wait(1400)
  }
  // Roles on Refunds: Approver approves, Requester requests, Viewer lists; held so it reads
  await click(page.getByRole('tab', { name: 'Roles' }))
  mark('roles')
  await wait(5000)
}
