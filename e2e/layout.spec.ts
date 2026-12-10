import { test, expect } from './fixtures'
import { apiGet } from './helpers'

const pages = ['/', '/pipeline', '/deals', '/contacts', '/organizations']

async function detailPages(page: import('@playwright/test').Page) {
  const [d] = await apiGet<{ id: number }[]>(page, '/deals')
  const [c] = await apiGet<{ id: number }[]>(page, '/contacts')
  const [o] = await apiGet<{ id: number }[]>(page, '/organizations')
  return [`/deals/${d.id}`, `/contacts/${c.id}`, `/organizations/${o.id}`]
}

for (const width of [1280, 1024]) {
  test(`at ${width} px every page fits without sideways page scroll (R5)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    await page.goto('/')
    for (const path of [...pages, ...(await detailPages(page))]) {
      await page.goto(path)
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
      await expect(page.locator('[aria-busy=true]')).toHaveCount(0)
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
      expect(overflow, `${path} overflows by ${overflow}px`).toBeLessThanOrEqual(0)
      const rail = await page.getByRole('navigation', { name: 'Main' }).boundingBox()
      expect(rail!.x).toBe(0)
    }
  })
}

test('at 1024 px the record tables show every column, actions included, without scrolling (R5)', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 800 })
  for (const path of ['/deals', '/contacts', '/organizations']) {
    await page.goto(path)
    await expect(page.locator('tbody tr').first()).toBeVisible()
    const t = await page.locator('.table-scroll').evaluate((el) => el.scrollWidth - el.clientWidth)
    expect(t, `${path} table is ${t}px too wide`).toBeLessThanOrEqual(0)
  }
})

test('the board scrolls inside itself when its columns do not fit (R70)', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 800 })
  await page.goto('/pipeline')
  await expect(page.locator('.deal-card').first()).toBeVisible()
  const board = await page.locator('.board').evaluate((el) => ({ scroll: el.scrollWidth, client: el.clientWidth }))
  expect(board.scroll).toBeGreaterThan(board.client)
})

test('below 860 px the rail becomes a row across the top (§5.3)', async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 900 })
  await page.goto('/')
  const rail = (await page.getByRole('navigation', { name: 'Main' }).boundingBox())!
  expect(rail.y).toBe(0)
  expect(rail.width).toBeGreaterThanOrEqual(790)
  expect(rail.height).toBeLessThan(140)
  const heading = (await page.getByRole('heading', { level: 1 }).boundingBox())!
  expect(heading.y).toBeGreaterThan(rail.y + rail.height - 1)
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
  expect(overflow).toBeLessThanOrEqual(0)
})
