// Devices: the fleet live across three sites; Deploy rolls the returns desk's screen v3 out to the 12
// kiosks in health-gated stages; returns-desk-1 opens, and a visit plays through its peripherals (tap, scan,
// weigh, snapshot, slip), each event sent on to the Refunds workflow; Dock 3's relay opens the loading bay
// door; then Claude is asked which scanners went offline, answered from SQL over the fleet's twins.
export default async ({ page, origin, click, type, wait, mark }) => {
  await page.goto(origin + '/?page=devices')
  await wait(2600) // the fleet counts in, telemetry ticking
  mark('rollout')
  await click(page.getByRole('button', { name: /Deploy to/ }))
  await wait(3800) // canary, 25%, 100%: each gate passes
  mark('desk')
  await click(page.getByRole('button', { name: 'Open returns-desk-1' }).last())
  await wait(4800) // tap, label scan, weigh, snapshot, slip: each → Refunds workflow
  mark('relay')
  await click(page.getByRole('switch', { name: 'Loading bay door' }))
  await wait(1500)
  mark('ask')
  await click(page.getByRole('button', { name: /Ask the fleet/ }))
  await wait(450)
  await type(page.getByRole('textbox', { name: 'Ask the fleet' }), 'Which scanners went offline at Dock 3?')
  await page.keyboard.press('Enter')
  await wait(3800) // the query, two rows, the answer
}
