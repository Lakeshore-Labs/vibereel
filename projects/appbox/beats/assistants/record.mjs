// Finance's Refunds Desk, configured: a line of instructions, a model (Claude Opus, then an open model
// on its own servers, held) and a harness, which operations it may see per
// app, a spend limit and "ask before writes", shared with Finance; the live summary follows each change;
// then a test chat where it reads, proposes the refund and waits for a yes.
export default async ({ page, origin, click, type, wait, mark }) => {
  await page.goto(origin + '/?page=assistant-editor')
  await wait(1200)
  mark('instructions')
  await type(page.getByPlaceholder('Add a line to the instructions'), 'Over $250, an approver says yes first.')
  await page.keyboard.press('Enter')
  await wait(900)
  mark('model')
  await click(page.getByRole('button', { name: /Claude Opus 5\.5/ }))
  await wait(900)
  await click(page.getByRole('button', { name: 'Provider Llama' })) // ends on an open model, on Meridian's own servers: the cost line drops
  await wait(3000)
  await click(page.getByRole('button', { name: 'Harness Pi' }))
  await wait(1000)
  mark('operations')
  await click(page.getByRole('button', { name: 'Approvers only' }))
  await wait(900)
  await click(page.getByRole('switch', { name: 'Stripe create_refund' }))
  await wait(1100)
  mark('limits')
  await click(page.getByRole('button', { name: '$50', exact: true }))
  await wait(700)
  await click(page.getByRole('switch', { name: 'Ask before writes' }))
  await wait(1200)
  mark('share')
  await click(page.getByRole('button', { name: 'Share', exact: true }))
  await wait(500)
  await click(page.getByRole('button', { name: 'Finance', exact: true }))
  await wait(900)
  mark('test')
  await click(page.getByRole('button', { name: 'Test', exact: true }))
  await wait(600)
  await click(page.getByRole('button', { name: /duplicate \$480/ }))
  await wait(4200)
}
