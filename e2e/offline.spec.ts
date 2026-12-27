import { cp, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import { extname, join, normalize } from 'node:path'
import { expect, test, type Page } from '@playwright/test'
import { addBean, button, link, saveBrew } from './helpers'

test.use({ locale: 'en-US' })

// A static host of our own, serving the build from a subfolder as GitHub Pages
// does. The tests can turn it off, or release a new version on it.
const TYPES: Record<string, string> = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webmanifest': 'application/manifest+json',
}
let folder: string
let server: Server
let url: string

test.beforeEach(async () => {
  folder = await mkdtemp(join(tmpdir(), 'drawdown-'))
  await cp('dist', folder, { recursive: true })
  server = createServer(async (request, response) => {
    const path = new URL(request.url!, 'http://localhost').pathname
    const file = normalize(path.replace(/^\/drawdown\//, '')).replace(/^[./]*$/, 'index.html')
    try {
      if (!path.startsWith('/drawdown/')) throw new Error('Outside the app')
      const body = await readFile(join(folder, file))
      response.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' }).end(body)
    } catch {
      response.writeHead(404).end()
    }
  })
  await new Promise<void>((resolve) => server.listen(0, 'localhost', resolve))
  url = `http://localhost:${(server.address() as AddressInfo).port}/drawdown/`
})
const stop = () =>
  new Promise<void>((resolve) => {
    server.close(() => resolve())
    server.closeAllConnections()
  })
test.afterEach(async () => {
  if (server.listening) await stop()
  await rm(folder, { recursive: true })
})

const visit = async (page: Page) => {
  await page.goto(url)
  await page.evaluate(async () => void (await navigator.serviceWorker.ready))
}

test('after one visit the app opens, saves and shares with the server gone', async ({ page }) => {
  await visit(page)
  await stop()

  await page.reload()
  await addBean(page, 'Offline bean')
  await link(page, 'New brew').click()
  await button(page, '4/5, Good').click()
  await saveBrew(page)
  await button(page, 'Share').click()
  const field = page.getByLabel('Link', { exact: true })
  await expect(field).toHaveValue(/\/drawdown\/#\/share\/./)
  const shared = await field.inputValue()

  await page.goto('about:blank')
  await page.goto(shared)
  await expect(page.getByText('Shared brew')).toBeVisible()
  await link(page, 'Settings').click()
  await expect(button(page, 'Export to a file')).toBeVisible()
  await link(page, 'Brewers Party : Drawdown, all beans').click()
  await expect(link(page, /Offline bean/)).toBeVisible()
})

test('a new version waits for the user to reload', async ({ page }, { project }) => {
  await visit(page)
  await page.reload()
  await expect(link(page, 'Add bean')).toBeVisible()
  await expect(button(page, 'Reload')).toBeHidden()

  const worker = join(folder, 'sw.js')
  await writeFile(worker, `${await readFile(worker, 'utf8')}\n// Next version`)
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
  await expect(button(page, 'Reload')).toBeVisible()
  await page.screenshot({ path: `test-results/shots/${project.name}-update.png` })

  // Still there after opening a form, which must not be interrupted.
  await link(page, 'Add bean').click()
  await page.getByLabel('Name').fill('Half filled')
  await expect(button(page, 'Reload')).toBeVisible()
  await expect(page.getByLabel('Name')).toHaveValue('Half filled')

  await Promise.all([page.waitForEvent('load'), button(page, 'Reload').click()])
  await expect(page.getByLabel('Name')).toHaveValue('')
  await expect(button(page, 'Reload')).toBeHidden()
  expect(await page.evaluate(async () => (await navigator.serviceWorker.getRegistration())?.waiting)).toBeNull()
})

test('the app can be installed', async ({ page, context }) => {
  await visit(page)
  const devtools = await context.newCDPSession(page)
  const { errors, data } = await devtools.send('Page.getAppManifest')
  expect(errors).toEqual([])
  const { installabilityErrors } = await devtools.send('Page.getInstallabilityErrors')
  // Test browsers are always private windows, which never offer to install.
  expect(installabilityErrors.map(({ errorId }) => errorId).filter((id) => id !== 'in-incognito')).toEqual([])

  const icons: { src: string; sizes: string }[] = JSON.parse(data!).icons
  for (const { src, sizes } of [...icons, { src: 'apple-touch-icon.png', sizes: '180x180' }]) {
    const size = await page.evaluate(async (address) => {
      const image = await createImageBitmap(await (await fetch(address)).blob())
      return `${image.width}x${image.height}`
    }, src)
    expect(size).toBe(sizes)
  }
})

test('the bar around the app follows the color mode', async ({ page }) => {
  const color = page.locator('meta[name="theme-color"]')
  await page.goto(url)
  await expect(color).toHaveAttribute('content', '#000')
  await link(page, 'Settings').click()
  await page.getByText('Light', { exact: true }).click()
  await expect(color).toHaveAttribute('content', '#fff')
})
