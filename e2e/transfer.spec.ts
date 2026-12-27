import { readFile } from 'node:fs/promises'
import { expect, test } from '@playwright/test'
import { addBean, button, expectNoSidewaysScroll, link, saveBrew, watchErrors } from './helpers'

test.use({ locale: 'en-US' })
let pageErrors: string[]
test.beforeEach(async ({ page }) => {
  pageErrors = watchErrors(page)
  await page.goto('/')
})
test.afterEach(() => expect(pageErrors).toEqual([]))

test('a shared brew opens in a clean browser and imports', async ({ page, browser }, { project }) => {
  await addBean(page, '<b>Las Flores</b>', 'SEY')
  await link(page, 'New brew').click()
  await button(page, '4/5, Good').click()
  await page.getByLabel('Tasting notes').fill('Sweet <img src=x onerror=alert(1)>')
  await page.locator('summary').click()
  await page.getByLabel('Water name').fill('Volvic')
  await saveBrew(page)
  await button(page, 'Share').click()
  const field = page.getByLabel('Link', { exact: true })
  await expect(field).toHaveValue(/#\/share\/[EF][\w-]+$/)
  await page.screenshot({ path: `test-results/shots/${project.name}-share.png` })
  const url = await field.inputValue()
  await page.getByLabel('Include bean info').uncheck()
  await expect(field).not.toHaveValue(url)

  const context = await browser.newContext({ ...project.use, locale: 'en-US' })
  const reader = await context.newPage()
  const readerErrors = watchErrors(reader)
  await reader.goto(url)
  await expect(reader.getByRole('heading', { name: '<b>Las Flores</b>' })).toBeVisible()
  await expect(reader.getByText('SEY')).toBeVisible()
  await expect(reader.getByText('Sweet <img src=x onerror=alert(1)>')).toBeVisible()
  await expect(reader.getByText('4/5')).toBeVisible()
  await expect(reader.locator('summary')).toContainText('Volvic')
  await expect(reader.locator('main img, main b')).toHaveCount(0)
  await expectNoSidewaysScroll(reader)
  await reader.screenshot({ path: `test-results/shots/${project.name}-shared.png`, fullPage: true })
  await link(reader, 'Brewers Party : Drawdown, all beans').click()
  await expect(reader.getByText('No beans yet.')).toBeVisible()

  await reader.goBack()
  await reader.getByLabel('Name of the new bean').fill('From a friend')
  await button(reader, 'Import brew').click()
  await expect(link(reader, 'Brew again')).toBeVisible()
  await reader.reload()
  await link(reader, /From a friend/).click()
  await expect(reader.getByText('SEY')).toBeVisible()
  await expect(reader.getByText('4/5')).toBeVisible()

  // Opened again, it can go to the bean that is there now.
  await reader.goto(url)
  await reader.getByRole('combobox', { name: /^Bean/ }).selectOption('From a friend')
  await button(reader, 'Import brew').click()
  await link(reader, /From a friend/).click()
  await expect(reader.getByText('4/5')).toHaveCount(2)
  expect(readerErrors).toEqual([])
  await context.close()
})

test('the link can be copied', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await addBean(page, 'Las Flores')
  await link(page, 'New brew').click()
  await saveBrew(page)
  await button(page, 'Share').click()
  await button(page, 'Copy link').click()
  await expect(page.getByText('Link copied.')).toBeVisible()
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    await page.getByLabel('Link', { exact: true }).inputValue(),
  )
})

test('damaged and newer links explain themselves', async ({ page }) => {
  await page.goto('/#/share/Bnonsense')
  await expect(page.getByText(/is damaged, incomplete/)).toBeVisible()
  await page.goto('/#/share/GAAAA')
  await expect(page.getByText(/newer version of Drawdown/)).toBeVisible()
})

test('export, replace and merge a backup', async ({ page }, { project }) => {
  await addBean(page, 'Las Flores', 'SEY')
  await link(page, 'New brew').click()
  await saveBrew(page)
  await link(page, 'Settings').click()
  await page.getByText('Light', { exact: true }).click()
  const downloading = page.waitForEvent('download')
  await button(page, 'Export to a file').click()
  const download = await downloading
  expect(download.suggestedFilename()).toMatch(/^drawdown-\d{4}-\d\d-\d\d\.json$/)
  const file = { name: 'backup.json', mimeType: 'application/json', buffer: await readFile(await download.path()) }
  const input = page.locator('input[type=file]')

  await page.getByText('Dark', { exact: true }).click()
  await addBean(page, 'Added later')
  await link(page, 'Settings').click()

  await input.setInputFiles({ ...file, buffer: Buffer.from('not a backup') })
  await expect(page.getByText(/is damaged, incomplete/)).toBeVisible()

  await input.setInputFiles(file)
  await expect(page.getByText(/1 bean and 1 brew\./)).toBeVisible()
  await page.screenshot({ path: `test-results/shots/${project.name}-import.png` })
  await button(page, 'Merge').click()
  await expect(page.getByText('Backup imported.')).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await page.screenshot({ path: `test-results/shots/${project.name}-settings.png`, fullPage: true })
  await link(page, 'Brewers Party : Drawdown, all beans').click()
  await expect(link(page, /Added later/)).toBeVisible()
  await expect(link(page, /Las Flores/)).toHaveCount(1)

  await link(page, 'Settings').click()
  await input.setInputFiles(file)
  await button(page, 'Replace…').click()
  await expect(page.getByText(/The 2 beans on this device/)).toBeVisible()
  await button(page, 'Cancel').click()
  await input.setInputFiles(file)
  await button(page, 'Replace…').click()
  await button(page, 'Replace everything').click()
  await expect(page.getByText('Backup imported.')).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
  await link(page, 'Brewers Party : Drawdown, all beans').click()
  await expect(link(page, /Las Flores/)).toBeVisible()
  await expect(link(page, /Added later/)).toHaveCount(0)
})
