import type { Locator, Page } from '@playwright/test'
import { expect, test } from './fixtures'

const LIGHT_PAGE = 'rgb(240, 244, 245)'
const DARK_PAGE = 'rgb(4, 35, 46)'
const BLACK = 'rgb(0, 0, 0)'
const SEA_MIST = 'rgb(205, 216, 219)'

const background = (locator: Locator) => locator.evaluate((el) => getComputedStyle(el).backgroundColor)
const color = (locator: Locator) => locator.evaluate((el) => getComputedStyle(el).color)
const theme = (page: Page) => page.locator('html').getAttribute('data-theme')
const toggle = (page: Page, mode: 'light' | 'dark') => page.getByRole('button', { name: `Switch to ${mode} mode` })

async function openDashboard(page: Page) {
  await page.goto('/')
  await expect(page.getByTestId('figure').first()).toBeVisible()
}

test('a fresh browser opens in light mode', async ({ page }) => {
  await openDashboard(page)
  expect(await theme(page)).toBe('light')
  expect(await background(page.locator('body'))).toBe(LIGHT_PAGE)
  await expect(toggle(page, 'dark')).toBeVisible()
})

test('switching to dark mode is kept after a reload and on other pages', async ({ page }) => {
  await openDashboard(page)
  await toggle(page, 'dark').click()
  await expect.poll(() => background(page.locator('body'))).toBe(DARK_PAGE)
  expect(await background(page.locator('.panel').first())).toBe(BLACK)

  await page.reload()
  await expect(page.getByTestId('figure').first()).toBeVisible()
  expect(await background(page.locator('body'))).toBe(DARK_PAGE)

  await page.getByRole('link', { name: 'Pipeline', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Pipeline' })).toBeVisible()
  expect(await background(page.locator('body'))).toBe(DARK_PAGE)
  await expect(toggle(page, 'light')).toBeVisible()
})

test('switching back to light mode is kept after a reload', async ({ page }) => {
  await openDashboard(page)
  await toggle(page, 'dark').click()
  await toggle(page, 'light').click()
  await page.reload()
  await expect(page.getByTestId('figure').first()).toBeVisible()
  expect(await theme(page)).toBe('light')
  expect(await background(page.locator('body'))).toBe(LIGHT_PAGE)
})

test('the page is dark before the app runs', async ({ page }) => {
  await openDashboard(page)
  await toggle(page, 'dark').click()
  await page.route('**/src/main.tsx', (route) => route.fulfill({ contentType: 'text/javascript', body: '' }))
  await page.reload()
  expect(await theme(page)).toBe('dark')
  expect(await background(page.locator('body'))).toBe(DARK_PAGE)
  await expect(page.getByTestId('figure')).toHaveCount(0)
})

test('dialogs follow dark mode', async ({ page }) => {
  await openDashboard(page)
  await toggle(page, 'dark').click()
  await page.getByRole('button', { name: 'New deal', exact: true }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  expect(await background(dialog)).toBe(BLACK)
  expect(await color(dialog)).toBe(SEA_MIST)
})
