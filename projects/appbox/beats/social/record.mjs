// Social: one inbox across Facebook, Instagram, LinkedIn, Google reviews and Messenger, each item with a
// drafted reply; the 1★ duplicate-charge review held for a person, approved by Dana; routine thanks sent
// within autonomy. Calendar: a week of posts, Approve week. Studio: "Announce faster refunds" → three
// concepts → a LinkedIn and an Instagram post from Meridian's photos.
export default async ({ page, origin, click, type, wait, mark }) => {
  await page.goto(origin + '/?page=social')
  mark('inbox')
  await wait(5000) // items stream in, the reply drafts, routine thanks go out
  await click(page.getByRole('button', { name: 'Approve & send' }), 'approve')
  await wait(1200)
  mark('calendar')
  await click(page.getByRole('button', { name: 'Calendar', exact: true }))
  await wait(1500)
  await click(page.getByRole('button', { name: 'Approve week' }))
  await wait(2200)
  mark('studio')
  await click(page.getByRole('button', { name: 'Studio', exact: true }))
  await wait(1000) // the brief, alone and large
  await type(page.getByRole('textbox', { name: 'Brief' }), 'Announce faster refunds', 'brief')
  await wait(500)
  await click(page.getByRole('button', { name: 'Generate' }), 'generate')
  await wait(2600) // three concepts, parked on before the posts
  await click(page.getByRole('button', { name: 'Concept Refunds in 48 hours' }), 'concept')
  await wait(4200) // the LinkedIn and Instagram posts build, then Add both to the calendar
}
