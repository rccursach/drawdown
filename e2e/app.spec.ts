import { expect, test } from '@playwright/test'
import { addBean, button, expectNoSidewaysScroll, link, pick, saveBrew, watchErrors } from './helpers'

test.use({ locale: 'en-US' })

let pageErrors: string[]
test.beforeEach(async ({ page }) => {
  pageErrors = watchErrors(page)
  await page.goto('/')
})
test.afterEach(() => expect(pageErrors).toEqual([]))

test('add a bean and a brew, reload, and find it with its score', async ({ page }, { project }) => {
  await addBean(page, 'Las Flores', 'SEY')
  await expect(page.getByText('SEY')).toBeVisible()
  await expectNoSidewaysScroll(page)

  await link(page, 'New brew').click()
  await expect(button(page, /^Grinder/)).toContainText('Comandante C40 MK4')
  await expect(page.getByLabel('Grind setting')).toHaveValue('25')
  await expect(page.getByLabel('Pour up to')).toHaveCount(4)
  await expect(page.getByText('1:15', { exact: true })).toBeVisible()
  await pick(page, /^Method/, 'neo 02 switch', 'Hario V60 NEO 02 Switch')
  await pick(page, /^Filter/, 't-92 02', 'CAFEC TH-1 / T-92 Light Roast 02')
  await expectNoSidewaysScroll(page)
  await page.screenshot({ path: `test-results/shots/${project.name}-form.png` })
  await button(page, '4/5, Good').click()
  await page.getByLabel('Tasting notes').fill('Sweet\n<b>clean</b>')
  await saveBrew(page)
  await expect(page.getByText('<b>clean</b>')).toBeVisible()
  await expectNoSidewaysScroll(page)
  await page.screenshot({ path: `test-results/shots/${project.name}-brew.png`, fullPage: true })

  await page.reload()
  await link(page, /Las Flores/).click()
  await expect(page.getByText('4/5')).toBeVisible()
  await expect(page.getByText(/Hario V60 NEO 02 Switch/)).toBeVisible()
  await expect(page.getByText(/20\sg\s:\s300\sg/)).toBeVisible()
  await expectNoSidewaysScroll(page)
  await page.screenshot({ path: `test-results/shots/${project.name}-bean.png`, fullPage: true })
})

test('changing the dose warns and leaves the pours alone', async ({ page }) => {
  await addBean(page, 'Las Flores')
  await link(page, 'New brew').click()
  await page.getByRole('textbox', { name: 'Water', exact: true }).fill('360')
  await expect(page.getByText('1:18', { exact: true })).toBeVisible()
  await expect(page.getByText('The last pour ends at 300 g, but the recipe has 360 g of water.')).toBeVisible()
  await expect(page.getByLabel('Pour up to').last()).toHaveValue('300')

  await button(page, '+ Add pour').click()
  await expect(page.getByLabel('Pour up to')).toHaveCount(5)
  await button(page, 'Remove pour 5').click()
  await button(page, 'Move pour 2 up').click()
  await expect(page.getByLabel('Pour up to').first()).toHaveValue('140')
  await expect(page.getByText('This target is not higher than the pour before it.')).toBeVisible()
  await saveBrew(page)
})

test('invalid brews explain what is missing', async ({ page }) => {
  await addBean(page, 'Las Flores')
  await link(page, 'New brew').click()
  await page.getByLabel('Coffee').fill('abc')
  await button(page, 'Save').click()
  await expect(page.getByRole('alert').filter({ hasText: 'Enter the coffee dose in grams.' })).toBeVisible()
  await page.getByLabel('Coffee').fill('18,5')
  await saveBrew(page)
  await expect(page.getByText('18.5 g : 300 g')).toBeVisible()
})

test('temperature modes, grinder change, brew again and template', async ({ page }) => {
  await addBean(page, 'Las Flores')
  await link(page, 'New brew').click()
  await page.getByText('Cold', { exact: true }).click()
  await expect(page.getByRole('slider', { name: 'Temperature' })).toHaveValue('25')
  await pick(page, /^Grinder/, 'zp6 special', '1Zpresso ZP6 Special')
  await expect(page.getByLabel('Grind setting')).toHaveValue('')
  await page.getByLabel('Grind setting').fill('4.5')
  await page.getByText('dial', { exact: true }).click()
  await button(page, '5/5, Amazing').click()
  await saveBrew(page)
  await expect(page.getByText('1Zpresso ZP6 Special, 4.5 dial')).toBeVisible()

  await link(page, 'Brew again').click()
  await expect(page.getByLabel('Grind setting')).toHaveValue('4.5')
  await expect(button(page, '5/5, Amazing')).toHaveAttribute('aria-pressed', 'false')
  await link(page, 'Cancel').click()
  await link(page, /5\/5|2026|20\d\d/).first().click()
  await button(page, 'Use as default template').click()
  await expect(page.getByText('New brews will start from this recipe.')).toBeVisible()
  await link(page, /Las Flores/).click()
  await link(page, 'New brew').click()
  await expect(page.getByLabel('Grind setting')).toHaveValue('4.5')

  await link(page, 'Settings').click()
  await button(page, 'Reset template').click()
  await link(page, 'Brewers Party : Drawdown, all beans').click()
  await link(page, /Las Flores/).click()
  await link(page, 'New brew').click()
  await expect(page.getByLabel('Grind setting')).toHaveValue('25')
})

test('used gear is starred on top, and can be unstarred', async ({ page }, { project }) => {
  await addBean(page, 'Las Flores')
  await link(page, 'New brew').click()
  await saveBrew(page)
  await link(page, 'Brew again').click()
  await button(page, /^Grinder/).click()
  await expect(page.getByRole('heading', { name: 'Favorites' })).toBeVisible()
  await page.screenshot({ path: `test-results/shots/${project.name}-picker.png` })
  await button(page, 'Remove Comandante C40 MK4 from favorites').click()
  await expect(page.getByRole('heading', { name: 'Favorites' })).toBeHidden()
})

test('gear can be added with a new brand, and deleted', async ({ page }) => {
  await addBean(page, 'Las Flores')
  await link(page, 'New brew').click()
  await button(page, /^Method/).click()
  await page.getByRole('searchbox').fill('Funnel')
  await button(page, 'Add “Funnel”').click()
  await page.getByRole('combobox', { name: /^Brand/ }).selectOption('New brand…')
  await page.getByLabel('Brand name').fill('Homemade')
  await page.getByRole('dialog').getByRole('button', { name: 'Save' }).click()
  await expect(button(page, /^Method/)).toContainText('Homemade Funnel')

  await button(page, /^Method/).click()
  await page.getByRole('searchbox').fill('funnel')
  await button(page, 'Delete Homemade Funnel').click()
  await button(page, 'Delete').click()
  await expect(page.getByText('Nothing matches.')).toBeVisible()
  await button(page, 'Close').click()
  await expect(button(page, /^Method/)).toContainText('Choose…')
})

test('a brew can have several accessories', async ({ page }, { project }) => {
  await addBean(page, 'Las Flores')
  await link(page, 'New brew').click()
  await pick(page, /^Accessories/, 'melodrip', 'Melodrip')
  await pick(page, /^Accessories/, 'orea fast', 'Orea V4 Fast Bottom')
  await button(page, /^Accessories/).click()
  await page.getByRole('searchbox').fill('melodrip')
  await expect(button(page, 'Melodrip')).toHaveCount(0) // Already chosen.
  await expect(button(page, 'Add “melodrip”')).toHaveCount(0)
  await page.getByRole('searchbox').fill('Spoon')
  await button(page, 'Add “Spoon”').click()
  await page.getByRole('dialog').getByRole('button', { name: 'Save' }).click()
  const chosen = page.getByRole('list', { name: 'Accessories' }).getByRole('listitem')
  await expect(chosen).toHaveCount(3)
  await expectNoSidewaysScroll(page)
  await page.locator('section', { hasText: 'Gear' }).first().screenshot({ path: `test-results/shots/${project.name}-accessories.png` })
  await button(page, 'Remove Melodrip').click()
  await expect(button(page, /^Accessories/)).toBeFocused()
  await saveBrew(page)
  await page.reload()
  await expect(page.getByText('Orea V4 Fast Bottom, Spoon')).toBeVisible()

  await link(page, 'Brew again').click()
  await expect(chosen).toHaveCount(2)
  await button(page, /^Accessories/).click()
  await expect(page.getByRole('heading', { name: 'Favorites' })).toBeHidden() // Both are in use already.
  await page.getByRole('searchbox').fill('melo')
  await button(page, 'Melodrip').click()
  await button(page, 'Remove Spoon').click()
  await button(page, /^Accessories/).click()
  await button(page, 'Delete Spoon').click()
  await button(page, 'Delete').click()
  await button(page, 'Close').click()
  await saveBrew(page)
  await expect(page.getByText('Orea V4 Fast Bottom, Melodrip')).toBeVisible()
})

test('a recipe can have instructions, which carry over', async ({ page }, { project }) => {
  await addBean(page, 'Las Flores')
  await link(page, 'New brew').click()
  await page.getByLabel('Instructions').fill('Stir the bloom 4 times with a chopstick.\nOpen the switch at 2:00.\n')
  await saveBrew(page)
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Instructions' })).toBeVisible()
  const text = page.getByText('Stir the bloom 4 times')
  expect(await text.innerText()).toBe('Stir the bloom 4 times with a chopstick.\nOpen the switch at 2:00.')
  await page.screenshot({ path: `test-results/shots/${project.name}-instructions.png`, fullPage: true })

  await link(page, 'Brew again').click()
  await expect(page.getByLabel('Instructions')).toHaveValue(/Open the switch at 2:00\.$/)
  await page.getByLabel('Instructions').scrollIntoViewIfNeeded()
  await page.getByLabel('Instructions').fill('')
  await page.screenshot({ path: `test-results/shots/${project.name}-instructions-form.png` })
  await saveBrew(page)
  await expect(page.getByRole('heading', { name: 'Instructions' })).toHaveCount(0)
})

test('beans sort by any column with empty values last', async ({ page }, { project }) => {
  await addBean(page, 'Alpha', 'SEY')
  await addBean(page, 'Bravo')
  await addBean(page, 'Charlie', 'April')
  await link(page, 'Brewers Party : Drawdown, all beans').click()
  await expect(link(page, 'Bravo')).toBeVisible()
  const names = () => page.getByRole('link', { name: /Alpha|Bravo|Charlie/ }).allTextContents()
  expect(await names()).toEqual(['Alpha', 'Bravo', 'Charlie'])
  if (project.name === 'phone') await page.getByLabel('Sort by').selectOption('Roaster')
  else await button(page, 'Roaster').click()
  await expect.poll(names).toEqual(['Charlie', 'Alpha', 'Bravo'])
  await (project.name === 'phone' ? button(page, 'Ascending') : button(page, /^Roaster/)).click()
  await expect.poll(names).toEqual(['Alpha', 'Charlie', 'Bravo'])
  await page.screenshot({ path: `test-results/shots/${project.name}-beans.png` })
})

test('deleting a bean says how many brews go with it', async ({ page }) => {
  await addBean(page, 'Las Flores')
  await link(page, 'New brew').click()
  await saveBrew(page)
  await link(page, /Las Flores/).click()
  await link(page, 'Edit').click()
  await button(page, 'Delete').click()
  await expect(page.getByText('Its 1 brew will be deleted too.')).toBeVisible()
  await page.getByRole('dialog').getByRole('button', { name: 'Delete' }).click()
  await expect(page.getByText('No beans yet.')).toBeVisible()
})

test('starts dark, and remembers light mode and Spanish', async ({ page }, { project }) => {
  const theme = () => page.evaluate(() => document.documentElement.dataset.theme)
  expect(await theme()).toBe('dark')
  await link(page, 'Settings').click()
  await page.getByText('Light', { exact: true }).click()
  await page.getByText('Español').click()
  await expect(page.getByRole('heading', { name: 'Ajustes' })).toBeVisible()
  await page.reload()
  expect(await theme()).toBe('light')
  await expect(page.locator('html')).toHaveAttribute('lang', 'es')
  await expect(page.getByRole('heading', { name: 'Ajustes' })).toBeVisible()
  await expectNoSidewaysScroll(page)
  await page.screenshot({ path: `test-results/shots/${project.name}-settings-es.png` })
})

test('a brew can be made with the keyboard alone', async ({ page }) => {
  await addBean(page, 'Las Flores')
  await link(page, 'New brew').focus()
  await page.keyboard.press('Enter')
  const tabTo = async (name: RegExp) => {
    const focused = () =>
      page.evaluate(() => {
        const element = document.activeElement!
        const labelledBy = element.getAttribute('aria-labelledby')?.split(' ').map((id) => document.getElementById(id)?.textContent)
        return element.getAttribute('aria-label') ?? labelledBy?.join(' ') ?? (element as HTMLInputElement).labels?.[0]?.textContent ?? element.textContent ?? ''
      })
    for (let i = 0; i < 80; i++) {
      if (name.test(await focused())) return
      await page.keyboard.press('Tab')
    }
    throw new Error(`Could not reach ${name}`)
  }
  await expect(page.getByLabel('Coffee')).toBeVisible()
  await tabTo(/^Method/)
  await page.keyboard.press('Enter')
  await expect(page.getByRole('searchbox')).toBeFocused()
  await page.keyboard.type('ufo v3')
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')
  await expect(button(page, /^Method/)).toContainText('Hello World UFO V3')
  await expect(button(page, /^Method/)).toBeFocused()
  await tabTo(/^Hot/)
  await page.keyboard.press('ArrowRight')
  await expect(page.getByRole('radio', { name: 'Cold' })).toBeChecked()
  await tabTo(/^3\/5/)
  await page.keyboard.press('Space')
  await tabTo(/^Save$/)
  await page.keyboard.press('Enter')
  await expect(page.getByText('3/5')).toBeVisible()
})

test('a missing page says so', async ({ page }) => {
  await page.goto('/#/brews/gone')
  await expect(page.getByRole('alert')).toContainText('This page has nothing to show.')
})

test('advanced tasting is optional, limited, and survives a reload', async ({ page }, { project }) => {
  await addBean(page, 'Las Flores')
  await link(page, 'New brew').click()
  await expect(page.getByLabel('I measured TDS')).toBeHidden()
  await page.locator('summary').click()

  await page.getByLabel('I measured TDS').check()
  await expect(page.getByText('19.5%')).toBeVisible()
  await expect(page.getByText('Estimated at 260 g.')).toBeVisible()
  await page.getByLabel('Beverage weight').fill('250')
  await page.getByRole('textbox', { name: /^TDS/ }).fill('1,45')
  await expect(page.getByText('18.1%')).toBeVisible()

  const slider = (name: string) => page.getByRole('slider', { name: `${name} intensity` })
  await expect(slider('Aroma')).toHaveAttribute('aria-valuetext', 'Not rated')
  await slider('Aroma').click() // The middle, where the thumb already rests.
  await expect(slider('Aroma')).toHaveAttribute('aria-valuetext', /^[78]$/)
  await slider('Acidity').fill('0')
  await slider('Sweetness').fill('9')
  await button(page, 'Clear Sweetness').click()
  await expect(slider('Sweetness')).toHaveAttribute('aria-valuetext', 'Not rated')

  const tastes = page.getByRole('group', { name: /^Main tastes/ })
  await tastes.getByRole('button', { name: 'Bitter' }).click()
  await tastes.getByRole('button', { name: 'Sweet' }).click()
  await expect(tastes.getByRole('button', { name: 'Umami' })).toBeDisabled()
  await page.getByLabel('Acidity notes').fill('Flat')
  await expectNoSidewaysScroll(page)
  await page.locator('summary').scrollIntoViewIfNeeded()
  await page.locator('details').screenshot({ path: `test-results/shots/${project.name}-advanced.png` })
  await saveBrew(page)

  await page.reload()
  await page.locator('summary').click()
  await expect(page.getByText('1.45%')).toBeVisible()
  await expect(page.getByText('250 g', { exact: true })).toBeVisible()
  await expect(page.getByText('Sweet, Bitter').or(page.getByText('Bitter, Sweet'))).toBeVisible()
  await expect(page.getByText('0/15')).toBeVisible()
  await expect(page.getByText('Flat')).toBeVisible()
  await expect(page.getByText('Sweetness', { exact: true })).toHaveCount(0)
  await page.locator('details').screenshot({ path: `test-results/shots/${project.name}-facts.png` })

  await link(page, 'Edit').click()
  await page.locator('summary').click()
  await expect(page.getByLabel('Beverage weight')).toHaveValue('250')
  await expect(slider('Acidity')).toHaveValue('0')
  await expect(slider('Sweetness')).toHaveAttribute('aria-valuetext', 'Not rated')
})

test('water is optional and carries over to the next brew', async ({ page }, { project }) => {
  await addBean(page, 'Las Flores')
  await link(page, 'New brew').click()
  await page.locator('summary').click()
  await page.getByLabel('Water name').fill('Third Wave Water')
  await page.getByLabel('Minerals').fill('abc')
  await page.getByLabel('Water notes').fill('Half strength')
  await page.locator('summary').click()
  await button(page, 'Save').click()
  await expect(page.getByText('Check the ppm of the water.')).toBeVisible()
  await page.getByLabel('Minerals').fill('75,5')
  await expectNoSidewaysScroll(page)
  await page.locator('details').screenshot({ path: `test-results/shots/${project.name}-water.png` })
  await saveBrew(page)

  await page.reload()
  await expect(page.locator('summary')).toContainText('Third Wave Water, 75.5 ppm')
  await page.locator('summary').click()
  await expect(page.getByText('Half strength')).toBeVisible()
  await page.locator('details').screenshot({ path: `test-results/shots/${project.name}-water-facts.png` })

  await link(page, 'Brew again').click()
  await expect(page.locator('summary')).toContainText('Third Wave Water')
  await page.locator('summary').click()
  await expect(page.getByLabel('Minerals')).toHaveValue('75.5')
  for (const label of ['Water name', 'Minerals', 'Water notes']) await page.getByLabel(label).fill('')
  await saveBrew(page)
  await expect(page.locator('summary')).toHaveCount(0)
})

test('a mistake in a collapsed section opens it', async ({ page }) => {
  await addBean(page, 'Las Flores')
  await link(page, 'New brew').click()
  await page.locator('summary').click()
  await page.getByLabel('I measured TDS').check()
  await page.getByLabel('Beverage weight').fill('abc')
  await page.locator('summary').click()
  await expect(page.getByLabel('Beverage weight')).toBeHidden()
  await button(page, 'Save').click()
  await expect(page.getByText('Check the TDS and beverage weight.')).toBeVisible()
  await expect(page.getByLabel('Beverage weight')).toBeVisible()
})

test('a pour can use a flow rate and note, and switching back loses nothing', async ({ page }, { project }) => {
  await addBean(page, 'Las Flores')
  await link(page, 'New brew').click()
  const second = page.getByRole('listitem').filter({ hasText: 'Pour 2' })
  const advanced = second.getByRole('checkbox')
  await second.getByText('Center').click()
  await advanced.check()
  await second.getByRole('textbox', { name: 'Flow rate' }).fill('6,5')
  await second.getByRole('textbox', { name: 'Note' }).fill('Slow spiral')
  await advanced.uncheck()
  await expect(second.getByRole('radio', { name: 'Center' })).toBeChecked()
  await advanced.check()
  await expect(second.getByRole('textbox', { name: 'Flow rate' })).toHaveValue('6.5')
  await second.screenshot({ path: `test-results/shots/${project.name}-pour.png` })
  await saveBrew(page)
  await page.reload()
  await expect(page.getByText('6.5 g/s, Slow spiral')).toBeVisible()
  await expect(page.getByText(/^Circular/)).toHaveCount(3)
})

test('advanced sections can always start expanded', async ({ page }) => {
  await link(page, 'Settings').click()
  await page.getByLabel('Always show advanced sections expanded').check()
  await addBean(page, 'Las Flores')
  await link(page, 'New brew').click()
  await expect(page.getByLabel('I measured TDS')).toBeVisible()
})

test('every page has a visible way back to the beans', async ({ page }, { project }) => {
  const back = link(page, '← Beans')
  const expectBeanList = () => expect(page.getByRole('heading', { name: 'Beans' })).toBeVisible()
  await addBean(page, 'Las Flores')
  await link(page, 'New brew').click()
  await saveBrew(page)
  await link(page, '← Las Flores').click()
  await expect(link(page, 'New brew')).toBeVisible()
  await page.screenshot({ path: `test-results/shots/${project.name}-back.png` })
  await back.click()
  await expectBeanList()

  await link(page, 'Settings').click()
  await page.screenshot({ path: `test-results/shots/${project.name}-back-settings.png` })
  await back.click()
  await expectBeanList()

  for (const address of ['beans/gone', 'nowhere', 'share/Bnonsense', 'share/AlM5pVzWlm8DAzQu4ojI1AABaFM0BLMy0kZTNASwAAQDAwA']) {
    await page.goto(`/#/${address}`)
    await back.click()
    await expectBeanList()
  }
})

test('the back button of the phone never goes in circles', async ({ page }) => {
  // Where each step back leads, down to where the app was opened.
  const stepsBack = async () => {
    const seen: string[] = []
    for (;;) {
      seen.push((await page.locator('h1').textContent())!)
      if (await page.evaluate(() => history.state.position === (window as never as { start: number }).start)) return seen
      const before = page.url()
      await page.goBack()
      await expect(page).not.toHaveURL(before)
      await expect(page.locator('h1')).toBeVisible()
    }
  }
  const isAt = (name: string | RegExp) => expect(page.getByRole('heading', { level: 1, name })).toBeVisible()
  await page.evaluate(() => Object.assign(window, { start: history.state.position }))

  // Up and down through beans, bean and brew, with every way of going up.
  await link(page, 'Add bean').click()
  await link(page, 'Cancel').click()
  await addBean(page, 'Las Flores')
  await link(page, 'New brew').click()
  await link(page, 'Cancel').click()
  await isAt('Las Flores')
  await link(page, 'New brew').click()
  await saveBrew(page)
  await link(page, 'Edit').click()
  await saveBrew(page)
  for (let round = 0; round < 2; round++) {
    await link(page, 'Brewers Party : Drawdown, all beans').click()
    await isAt('Beans')
    await link(page, /Las Flores/).click()
    await page.locator('main').getByRole('link', { name: /20\d\d/ }).click()
    await link(page, '← Las Flores').click()
    await isAt('Las Flores')
    await page.locator('main').getByRole('link', { name: /20\d\d/ }).click()
    await expect(link(page, 'Brew again')).toBeVisible()
  }
  expect(await stepsBack()).toEqual([expect.stringMatching(/20\d\d/), 'Las Flores', 'Beans'])

  // Still true after a reload, and after deleting.
  await link(page, /Las Flores/).click()
  await page.locator('main').getByRole('link', { name: /20\d\d/ }).click()
  await expect(link(page, 'Brew again')).toBeVisible()
  const start = await page.evaluate(() => (window as never as { start: number }).start)
  await page.reload()
  await page.evaluate((start) => Object.assign(window, { start }), start)
  await button(page, 'Delete').click()
  await page.getByRole('dialog').getByRole('button', { name: 'Delete' }).click()
  await isAt('Las Flores')
  expect(await stepsBack()).toEqual(['Las Flores', 'Beans'])
})

test('a double tap on a back link goes up only once', async ({ page }) => {
  await addBean(page, 'Las Flores')
  await link(page, 'New brew').click()
  await saveBrew(page)
  await link(page, '← Las Flores').evaluate((element: HTMLElement) => {
    element.click()
    element.click()
  })
  await expect(page.getByRole('heading', { name: 'Las Flores' })).toBeVisible()
  await page.waitForTimeout(300)
  await expect(page.getByRole('heading', { name: 'Las Flores' })).toBeVisible()
  await link(page, 'Brewers Party : Drawdown, all beans').click()
  await expect(page.getByRole('heading', { name: 'Beans' })).toBeVisible()
})

test('list links never cover the rest of the page', async ({ page }) => {
  // Safari ignores "position: relative" on table rows, so nothing may rely on it.
  await page.addStyleTag({ content: 'tr { position: static !important; }' })
  await addBean(page, 'Las Flores')
  await link(page, 'New brew').click()
  await saveBrew(page)
  await link(page, 'Brewers Party : Drawdown, all beans').click()
  const home = link(page, 'Brewers Party : Drawdown, all beans')
  await expect(page.getByRole('heading', { name: 'Beans' })).toBeVisible()
  const isOnTop = () =>
    home.evaluate((element) => {
      const { x, y, width, height } = element.getBoundingClientRect()
      return element.contains(document.elementFromPoint(x + width / 2, y + height / 2))
    })
  await expect(link(page, /Las Flores/)).toBeVisible()
  expect(await isOnTop()).toBe(true)
  await link(page, /Las Flores/).click()
  await expect(page.locator('main').getByRole('link', { name: /20\d\d/ })).toBeVisible()
  expect(await isOnTop()).toBe(true)
})

test('a click anywhere on a list row opens it, once', async ({ page }) => {
  await addBean(page, 'Las Flores', 'SEY')
  await link(page, 'Brewers Party : Drawdown, all beans').click()
  await expect(page.getByRole('heading', { name: 'Beans' })).toBeVisible()
  const entries = await page.evaluate(() => history.state.position)
  const { x, y } = (await page.getByText('SEY', { exact: true }).boundingBox())!
  await page.mouse.click(x + 5, y + 5)
  await expect(page.getByRole('heading', { name: 'Las Flores' })).toBeVisible()
  expect(await page.evaluate(() => history.state.position)).toBe(entries + 1)
  await page.goBack()
  await link(page, /Las Flores/).click()
  await expect(page.getByRole('heading', { name: 'Las Flores' })).toBeVisible()
  expect(await page.evaluate(() => history.state.position)).toBe(entries + 1)
})

test('an address entered while the app is still starting is not lost', async ({ page }) => {
  let release = () => {}
  const held = new Promise<void>((resolve) => (release = resolve))
  await page.route(/BeanListPage.*\.js/, async (route) => {
    await held
    await route.continue()
  })
  // This event can arrive after the router has started, which is too late to rely on.
  await page.addInitScript(() => addEventListener('hashchange', (event) => event.stopImmediatePropagation(), true))
  await page.goto('about:blank')
  const firstPage = page.waitForRequest(/BeanListPage.*\.js/)
  await page.goto('/', { waitUntil: 'commit' })
  await firstPage
  await page.evaluate(() => void (location.hash = '#/brews/gone'))
  release()
  await expect(page.getByRole('alert')).toContainText('This page has nothing to show.')
  await expect(page).toHaveURL(/#\/brews\/gone$/)
})
