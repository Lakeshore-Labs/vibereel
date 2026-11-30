// The checkout plays on its own: git clone, go build, ./refunds serving locally, then Claude Code over MCP
// adds refundReason, the build passes, and the Refunds page shows each reason.
export default async ({ page, origin, wait, mark }) => {
  await page.goto(origin + '/?page=devterm')
  const at = [[0, 'clone'], [2.0, 'build'], [3.9, 'run'], [5.8, 'claude'], [9.3, 'change'], [11.0, 'built'], [12.2, 'shown']]
  let now = 0
  for (const [t, name] of at) { await wait((t - now) * 1000); now = t; mark(name) }
  await wait((15.5 - now) * 1000)
}
