import { expect, test, type Page } from '@playwright/test'
import { addBean, button, link, saveBrew } from './helpers'

test.skip(({ isMobile }) => !isMobile, 'Only touch screens have an on-screen keyboard')

/**
 * Chrome cannot open a real keyboard here. This one acts like the iPhone's: it opens a moment
 * after a text field gets the focus, and covers the page, which keeps its size.
 */
const imitateKeyboard = (page: Page, keyboard: number, pan: number) =>
  page.addInitScript(
    ([keyboard, pan]) => {
      const view = Object.assign(new EventTarget(), { scale: 1, offsetTop: 0, height: 0 })
      const open = () => document.activeElement?.matches('textarea, [type=text], [type=search], [type=date], [type=datetime-local]')
      const update = () => {
        const height = document.documentElement.clientHeight - (open() ? keyboard : 0)
        if (height === view.height) return
        view.height = height
        view.offsetTop = open() ? pan : 0
        view.dispatchEvent(new Event('resize'))
      }
      Object.defineProperty(window, 'visualViewport', { value: view })
      document.addEventListener('DOMContentLoaded', update)
      document.addEventListener('focusin', () => setTimeout(update, 60))
      document.addEventListener('focusout', () => setTimeout(update, 60))
    },
    [keyboard, pan] as const,
  )

/** What of the focused field, the label included, is outside the part the keyboard leaves. */
const hiddenPart = (page: Page) =>
  page.evaluate(() => {
    const view = window.visualViewport!
    const box = (document.activeElement!.closest('.field') ?? document.activeElement!).getBoundingClientRect()
    const top = box.top - view.offsetTop
    // A field taller than the space only has to show from its top.
    return Math.max(0, -top, top + Math.min(box.height, view.height - 24) - view.height)
  })

for (const { name, width, height, keyboard, pan } of [
  { name: 'iPhone SE', width: 375, height: 667, keyboard: 304, pan: 0 },
  { name: 'iPhone SE in Safari, moved by the browser', width: 375, height: 553, keyboard: 260, pan: 90 },
  { name: 'iPhone SE sideways', width: 667, height: 375, keyboard: 206, pan: 0 },
  { name: 'large iPhone', width: 430, height: 932, keyboard: 380, pan: 0 },
]) {
  test(`the keyboard hides nothing on ${name}`, async ({ page }) => {
    await imitateKeyboard(page, keyboard, pan)
    await page.setViewportSize({ width, height })
    await page.goto('/')
    await addBean(page, 'Las Flores')
    await link(page, 'New brew').click()
    const bar = page.locator('.save-bar')
    await expect(bar).toHaveCSS('position', 'sticky')
    await page.locator('summary').click()

    const fields = page.locator('main form').locator('textarea, input[type=text]')
    expect(await fields.count()).toBeGreaterThan(15)
    for (const field of await fields.all()) {
      await field.evaluate((element: HTMLElement) => element.focus({ preventScroll: true }))
      await expect.poll(() => hiddenPart(page)).toBe(0)
      await expect(bar).toHaveCSS('position', 'static')
    }
    await page.evaluate(() => (document.activeElement as HTMLElement).blur())
    await expect(bar).toHaveCSS('position', 'sticky')

    // The list of gear, down to its last option.
    await page.getByRole('button', { name: /^Filter/ }).click()
    const search = page.getByRole('searchbox')
    await search.focus()
    const dialog = page.locator('dialog[open]')
    await expect.poll(async () => (await dialog.boundingBox())?.y).toBe(pan)
    const box = (await dialog.boundingBox())!
    expect(box.y + box.height).toBeLessThanOrEqual(pan + height - keyboard)
    await expect.poll(() => hiddenPart(page)).toBe(0)
    await search.fill('cafec')
    await expect.poll(async () => (await dialog.boundingBox())?.y).toBe(pan)
    await page.screenshot({ path: `test-results/shots/keyboard-picker-${width}x${height}.png`, clip: { x: 0, y: pan, width, height: height - keyboard } })
    await page.locator('button.option').last().click()
    await expect(dialog).toHaveCount(0)

    await page.getByLabel('Instructions').focus()
    await expect.poll(() => hiddenPart(page)).toBe(0)
    await page.screenshot({ path: `test-results/shots/keyboard-${width}x${height}.png`, clip: { x: 0, y: pan, width, height: height - keyboard } })
    await saveBrew(page)
    await expect(button(page, 'Share')).toBeVisible()
  })
}
