import { expect, type Page } from '@playwright/test'

/** Collects everything that goes wrong on a page. Tests expect it to stay empty. */
export const watchErrors = (page: Page): string[] => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (['error', 'warning'].includes(message.type())) errors.push(message.text())
  })
  return errors
}

export const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name, exact: typeof name === 'string' })
export const link = (page: Page, name: string | RegExp) => page.getByRole('link', { name, exact: typeof name === 'string' })

export const addBean = async (page: Page, name: string, roaster?: string) => {
  await link(page, 'Brewers Party : Drawdown, all beans').click()
  await link(page, 'Add bean').click()
  await page.getByLabel('Name').fill(name)
  if (roaster) {
    await button(page, /^Roaster/).click()
    await page.getByRole('searchbox').fill(roaster)
    const add = button(page, `Add “${roaster}”`)
    if (await add.isVisible()) await add.click()
    else await button(page, roaster).click()
  }
  await button(page, 'Save').click()
  await expect(page.getByRole('heading', { name })).toBeVisible()
}
export const pick = async (page: Page, field: RegExp, query: string, name: string) => {
  await button(page, field).click()
  await page.getByRole('searchbox').fill(query)
  await button(page, name).click()
}
export const saveBrew = async (page: Page) => {
  await button(page, 'Save').click()
  await expect(link(page, 'Brew again')).toBeVisible()
}
export const expectNoSidewaysScroll = async (page: Page) =>
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0)
