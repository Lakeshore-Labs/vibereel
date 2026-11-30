// Install anywhere: Meridian exports Refunds v15 (source, no data); the package travels to Northwind
// Freight, whose desktop takes Northwind's brand; it lands on the Meridian Apps shelf of Northwind's App
// Store; Install migrates, generates, applies access, binds Stripe, publishes; Refunds opens on Northwind's desktop.
export default async ({ page, origin, click, wait, mark }) => {
  await page.goto(origin + '/?story=install&show=install')
  await wait(2000) // the package's contents count in
  mark('export')
  await click(page.getByRole('button', { name: 'Export v15' }))
  await wait(3300) // stamped, then it travels; the brand turns to Northwind's
  mark('store')
  await wait(1300)
  await click(page.getByRole('button', { name: 'Install Refunds' }))
  await wait(2000) // migrated, generated, access applied
  mark('bind')
  await click(page.getByRole('button', { name: 'Connect', exact: true }))
  await wait(1700)
  mark('live')
  await click(page.getByRole('button', { name: 'Open Refunds', exact: true }))
  await wait(2600)
}
