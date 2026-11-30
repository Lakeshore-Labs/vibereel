// Combine anything: Dana's request in the builder; Social, Refunds and Devices snap to Review Recovery
// through bindings; its kinds, operations and workflow fill in, published; then it runs: a 1★ review,
// refund case RC-1042, the returns-desk screen, the public reply waiting for approval.
export default async ({ page, origin, click, wait, mark }) => {
  await page.goto(origin + '/?page=recovery')
  mark('ask')
  await wait(2500) // the request types out
  await click(page.getByRole('button', { name: 'Build' }), 'build')
  mark('wire')
  await wait(5900) // bound, built, published
  mark('run')
  await wait(6200) // review → case → screen → reply
}
