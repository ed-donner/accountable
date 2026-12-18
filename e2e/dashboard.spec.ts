import { expect, test } from './fixtures'

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible()
  await expect(page.getByTestId('figure').first()).toBeVisible()
})

test('the summary band shows four figures', async ({ page }) => {
  await expect(page.getByTestId('figure')).toHaveCount(4)
  await expect(page.getByTestId('figure').first()).toContainText('Revenue won this month')
  await expect(page.getByRole('link', { name: /Expected revenue by open stage/ })).toBeVisible()
})

test('a line chart, a bar chart and the funnel are visible', async ({ page }) => {
  await expect(page.locator('.recharts-area-curve')).toBeVisible()
  await expect(page.locator('.recharts-bar-rectangle').first()).toBeVisible()
  await expect(page.getByTestId('funnel').getByRole('img')).toBeVisible()
})

test('hovering a funnel band shows its tooltip', async ({ page }) => {
  await page.locator('[data-band="proposal"]').hover()
  await expect(page.getByRole('tooltip')).toContainText('Proposal')
  await expect(page.getByRole('tooltip')).toContainText('reached this stage')
})

test('the funnel still fits its panel after the window is resized', async ({ page }) => {
  const fill = () =>
    page
      .getByTestId('funnel')
      .evaluate((box) => Math.round(box.querySelector('svg')!.getBoundingClientRect().width - box.clientWidth))
  await expect.poll(fill).toBe(0)
  for (const width of [1280, 1700]) {
    const before = await page.getByTestId('funnel').evaluate((box) => box.clientWidth)
    await page.setViewportSize({ width, height: 900 })
    await expect.poll(() => page.getByTestId('funnel').evaluate((box) => box.clientWidth)).not.toBe(before)
    await expect.poll(fill).toBe(0)
  }
})

test('follow-ups show overdue and upcoming items', async ({ page }) => {
  await expect(page.getByRole('list', { name: 'Overdue' }).getByTestId('follow-up').first()).toBeVisible()
  await expect(page.getByRole('list', { name: 'Next 7 days' }).getByTestId('follow-up').first()).toBeVisible()
  await expect(page.getByRole('list', { name: 'Overdue' }).getByTestId('follow-up').first()).toContainText(/\d+d late/)
})

test('recent activity has entries', async ({ page }) => {
  const recent = page.getByRole('region', { name: 'Recent activity' })
  await expect(recent.locator('tbody tr')).toHaveCount(10)
})
