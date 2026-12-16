import type { Locator, Page } from '@playwright/test'
import { expect, test } from './fixtures'
import { signedOutState } from './token'

const LIGHT_PAGE = 'rgb(240, 244, 245)'
const DARK_PAGE = 'rgb(4, 35, 46)'
const BLACK = 'rgb(0, 0, 0)'
const WHITE = 'rgb(255, 255, 255)'
const SEA_MIST = 'rgb(205, 216, 219)'

const background = (locator: Locator) => locator.evaluate((el) => getComputedStyle(el).backgroundColor)
const color = (locator: Locator) => locator.evaluate((el) => getComputedStyle(el).color)
const theme = (page: Page) => page.locator('html').getAttribute('data-theme')
const stored = (page: Page) => page.evaluate(() => localStorage.getItem('accountable-theme'))

type Choice = 'Light' | 'Dark' | 'System'

async function choose(page: Page, choice: Choice) {
  await page.getByRole('button', { name: 'Account menu' }).click()
  await page.getByRole('menuitemradio', { name: choice }).click()
  await page.keyboard.press('Escape')
}

async function openDashboard(page: Page) {
  await page.goto('/')
  await expect(page.getByTestId('figure').first()).toBeVisible()
}

test('a fresh browser opens in light mode, and the rail has no toggle', async ({ page }) => {
  await openDashboard(page)
  expect(await theme(page)).toBe('light')
  expect(await background(page.locator('body'))).toBe(LIGHT_PAGE)
  await expect(page.getByRole('navigation', { name: 'Sections' }).getByRole('button')).toHaveCount(0)
})

for (const { choice, mode, page: pageColor } of [
  { choice: 'Dark' as const, mode: 'dark', page: DARK_PAGE },
  { choice: 'Light' as const, mode: 'light', page: LIGHT_PAGE },
  { choice: 'System' as const, mode: 'light', page: LIGHT_PAGE },
]) {
  test(`choosing ${choice} in the menu is kept after a reload and on other pages`, async ({ page }) => {
    await openDashboard(page)
    if (choice === 'Light') await choose(page, 'Dark')
    await choose(page, choice)
    await expect.poll(() => theme(page)).toBe(mode)
    expect(await background(page.locator('body'))).toBe(pageColor)

    await page.reload()
    await expect(page.getByTestId('figure').first()).toBeVisible()
    expect(await theme(page)).toBe(mode)
    expect(await stored(page)).toBe(choice.toLowerCase())

    await page.getByRole('link', { name: 'Pipeline', exact: true }).click()
    await expect(page.getByRole('heading', { name: 'Pipeline' })).toBeVisible()
    expect(await background(page.locator('body'))).toBe(pageColor)

    await page.getByRole('button', { name: 'Account menu' }).click()
    await expect(page.getByRole('menuitemradio', { name: choice })).toHaveAttribute('aria-checked', 'true')
  })
}

test('System follows the device, without a reload', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' })
  await openDashboard(page)
  await choose(page, 'System')
  await expect.poll(() => theme(page)).toBe('dark')
  expect(await background(page.locator('body'))).toBe(DARK_PAGE)

  await page.emulateMedia({ colorScheme: 'light' })
  await expect.poll(() => theme(page)).toBe('light')
  expect(await background(page.locator('body'))).toBe(LIGHT_PAGE)
})

test.describe('before the app runs', () => {
  const blockApp = (page: Page) =>
    page.route('**/src/main.tsx', (route) => route.fulfill({ contentType: 'text/javascript', body: '' }))

  test('the page is dark with Dark stored', async ({ page }) => {
    await openDashboard(page)
    await choose(page, 'Dark')
    await blockApp(page)
    await page.reload()
    expect(await theme(page)).toBe('dark')
    expect(await background(page.locator('body'))).toBe(DARK_PAGE)
    await expect(page.getByTestId('figure')).toHaveCount(0)
  })

  test('the page is dark with System stored on a dark device', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' })
    await openDashboard(page)
    await choose(page, 'System')
    await blockApp(page)
    await page.reload()
    expect(await theme(page)).toBe('dark')
    expect(await background(page.locator('body'))).toBe(DARK_PAGE)
  })
})

test.describe('signed out', () => {
  test.use({ storageState: signedOutState })

  test('the sign-in screen follows the saved theme', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('accountable-theme', 'dark'))
    await page.goto('/')
    const card = page.locator('.sign-in-card')
    await expect(card).toBeVisible()
    expect(await background(page.locator('body'))).toBe(DARK_PAGE)
    expect(await background(card)).toBe(BLACK)
  })
})

test('a table’s search placeholder is readable in dark mode', async ({ page }) => {
  await openDashboard(page)
  await choose(page, 'Dark')
  await page.goto('/deals')
  const placeholder = await page.getByRole('searchbox').evaluate((el) => getComputedStyle(el, '::placeholder').color)
  expect(placeholder).toBe('rgb(138, 163, 171)')
})

test('dialogs, the search panel and the menu follow the mode', async ({ page }) => {
  await openDashboard(page)
  await choose(page, 'Dark')

  await page.getByRole('button', { name: 'New deal', exact: true }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  expect(await background(dialog)).toBe(BLACK)
  expect(await color(dialog)).toBe(SEA_MIST)
  await page.keyboard.press('Escape')

  await page.getByRole('combobox', { name: 'Search' }).fill('a')
  const panel = page.getByRole('listbox')
  await expect(panel).toBeVisible()
  expect(await background(panel.locator('xpath=..'))).toBe(BLACK)
  expect(await background(page.locator('.search-field'))).toBe(BLACK)
  await page.keyboard.press('Escape')

  await page.getByRole('button', { name: 'Account menu' }).click()
  const menu = page.getByRole('menu')
  expect(await background(menu)).toBe(BLACK)
  expect(await color(menu)).toBe(SEA_MIST)

  await page.keyboard.press('Escape')
  await choose(page, 'Light')
  await page.getByRole('button', { name: 'Account menu' }).click()
  expect(await background(page.getByRole('menu'))).toBe(WHITE)
})
