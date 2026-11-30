// The desktop's shells and skins: the Control Center steps through shells over a real app, then the
// mode and the wallpaper, then Appearance's corners, density, font and mode.
export default async ({ page, origin, click, wait, mark }) => {
  const panel = async () => {
    if (!(await page.getByRole('group', { name: 'Wallpaper' }).isVisible().catch(() => false))) {
      await click(page.getByRole('button', { name: 'Control Center' }).first())
      await wait(700)
    }
  }
  const choose = async (name, ms = 1700) => {
    await panel()
    mark(name)
    await click(page.getByRole('button', { name, exact: true }).first())
    await wait(ms)
  }
  await page.goto(origin + '/?story=before&show=incidents')
  await wait(2200)
  for (const shell of ['Liquid', 'Ninety-five', 'HAL', 'Spine', 'Bar', 'Island']) await choose(shell)
  await choose('Classic', 1200)
  await choose('Dark', 1300)
  await choose('Wallpaper aurora', 1300)
  await choose('Wallpaper lagoon', 1300)
  await choose('Light', 1300)
  await page.keyboard.press('Escape')
  await wait(500)
  // Appearance: the corners, the density, the font, the mode (its palette list stays out: real brands' names)
  mark('appearance')
  await click(page.getByRole('navigation', { name: 'Dock' }).getByRole('button', { name: 'Appearance' }))
  await wait(1500)
  for (const [group, value] of [['Corners', 'lg'], ['Font', 'manrope'], ['Density', 'spacious'], ['Mode', 'dark'], ['Corners', 'none'], ['Mode', 'light'], ['Font', 'geist']]) {
    await click(page.getByRole('radiogroup', { name: group }).getByRole('radio', { name: value, exact: true }))
    await wait(1100)
  }
  await wait(1200)
}
