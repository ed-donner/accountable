import type { APIRequestContext, Page } from '@playwright/test'
import { expect, test } from './fixtures'
import { api, dragCard, row, uniqueName } from './helpers'

const column = (page: Page, stage: string) => page.locator(`[data-stage="${stage}"]`)
const card = (page: Page, name: string) => page.locator(`[data-deal="${name}"]`)
const tile = (page: Page, stage: string) => page.getByTestId(`tile-${stage}`)
const dollars = async (locator: ReturnType<Page['locator']>) =>
  Number((await locator.textContent())!.replace(/[^0-9]/g, ''))
const order = (page: Page, stage: string) =>
  column(page, stage)
    .locator('[data-deal]')
    .evaluateAll((els) => els.map((e) => e.getAttribute('data-deal')))

async function makeDeal(request: APIRequestContext, stage: string, value = 10000, name = uniqueName('Board deal')) {
  const org = (await api(request, 'get', '/organizations'))[0]
  await api(request, 'post', '/deals', { name, organization_id: org.id, value, stage })
  return name
}

/** Opens the board and waits until the given card is on it. */
async function openBoard(page: Page, name: string) {
  await page.goto('/pipeline')
  await expect(card(page, name)).toBeVisible()
}

async function drop(page: Page, name: string, target: ReturnType<Page['locator']>, offsetY = 0.5) {
  const moved = page.waitForResponse((r) => r.url().includes('/move') && r.request().method() === 'POST')
  await dragCard(page, card(page, name), target, offsetY)
  return moved
}

test('drag a card from Qualified to Proposal', async ({ page, request }) => {
  const name = await makeDeal(request, 'qualified', 10000)
  await openBoard(page, name)
  const before = {
    qualified: await dollars(tile(page, 'qualified').getByTestId('value')),
    proposal: await dollars(tile(page, 'proposal').getByTestId('value')),
    expected: await dollars(page.getByTestId('open-expected')),
  }
  const response = drop(page, name, column(page, 'proposal').locator('[data-deal]').first(), 0.25)
  await expect(tile(page, 'qualified').getByTestId('value')).toHaveText(
    `$${(before.qualified - 10000).toLocaleString('en-US')}`,
  )
  await expect(tile(page, 'proposal').getByTestId('value')).toHaveText(
    `$${(before.proposal + 10000).toLocaleString('en-US')}`,
  )
  await expect(page.getByTestId('open-expected')).toHaveText(`$${(before.expected + 2500).toLocaleString('en-US')}`)
  await expect(card(page, name)).toContainText('50%')
  expect((await response).ok()).toBeTruthy()

  const placed = await order(page, 'proposal')
  expect(placed[0]).toBe(name)
  await page.reload()
  await expect(card(page, name)).toBeVisible()
  expect(await order(page, 'proposal')).toEqual(placed)

  await page.goto('/deals')
  await page.getByRole('searchbox').fill(name)
  await expect(row(page, name)).toContainText('Proposal')
  await expect(row(page, name)).toContainText('50%')
})

test('drag a card to Won', async ({ page, request }) => {
  const name = await makeDeal(request, 'negotiation', 20000)
  await openBoard(page, name)
  const open = await dollars(page.getByTestId('open-value'))
  const response = drop(page, name, column(page, 'won').locator('[data-deal]').first(), 0.25)
  await expect(page.getByTestId('open-value')).toHaveText(`$${(open - 20000).toLocaleString('en-US')}`)
  await response
  await card(page, name).click()
  const today = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date())
  await expect(page.locator('.facts')).toContainText(today)
  await expect(page.locator('.facts')).toContainText('100%')
})

test('drag within a column, up and down, and the order is kept', async ({ page, request }) => {
  const [a, b, c] = ['A', 'B', 'C'].map((l) => uniqueName(`Order ${l}`))
  for (const name of [a, b, c]) await makeDeal(request, 'new', 1000, name)
  await openBoard(page, a)
  expect((await order(page, 'new')).slice(0, 3)).toEqual([c, b, a])

  await (await drop(page, a, card(page, c), 0.3)).finished()
  await expect.poll(async () => (await order(page, 'new')).slice(0, 3)).toEqual([a, c, b])
  await page.reload()
  await expect(card(page, a)).toBeVisible()
  expect((await order(page, 'new')).slice(0, 3)).toEqual([a, c, b])

  await (await drop(page, a, card(page, b), 0.7)).finished()
  await expect.poll(async () => (await order(page, 'new')).slice(0, 3)).toEqual([c, b, a])
  await page.reload()
  await expect(card(page, a)).toBeVisible()
  expect((await order(page, 'new')).slice(0, 3)).toEqual([c, b, a])
})

test('drop into an empty column', async ({ page, request }) => {
  const deals = await api(request, 'get', '/deals')
  for (const deal of deals.filter((d: { stage: string }) => d.stage === 'lost')) {
    await api(request, 'post', `/deals/${deal.id}/move`, { stage: 'qualified', position: 0 })
  }
  const name = await makeDeal(request, 'new')
  await openBoard(page, name)
  await expect(column(page, 'lost').getByText('Drop a deal here')).toBeVisible()
  await (await drop(page, name, column(page, 'lost'))).finished()
  await page.reload()
  await expect(card(page, name)).toBeVisible()
  expect(await order(page, 'lost')).toEqual([name])
  await expect(card(page, name)).toContainText('0%')
})

test('"+" on Negotiation adds a deal in Negotiation at 75%', async ({ page }) => {
  const name = uniqueName('Plus deal')
  await page.goto('/pipeline')
  await page.getByRole('button', { name: 'New deal in Negotiation' }).click()
  await expect(page.getByLabel('Stage')).toHaveValue('negotiation')
  await expect(page.getByLabel('Probability (%)')).toHaveValue('75')
  await page.getByLabel('Name').fill(name)
  await page.locator('#deal-org').click()
  await page.getByRole('option').first().click()
  await page.getByLabel('Value (USD)').fill('5000')
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByRole('dialog')).toBeHidden()
  expect((await order(page, 'negotiation'))[0]).toBe(name)
  await expect(card(page, name)).toContainText('75%')
})

test('late cards show Late', async ({ page }) => {
  await page.goto('/pipeline')
  await expect(card(page, 'Route planning')).toContainText(/Late · \d+d/)
})

test('a card can be moved to the next column with the keyboard', async ({ page, request }) => {
  const name = await makeDeal(request, 'new')
  await openBoard(page, name)
  await card(page, name).focus()
  const moved = page.waitForResponse((r) => r.url().includes('/move') && r.request().method() === 'POST')
  await page.keyboard.press('Space')
  await expect(page.locator('.card.floating')).toBeVisible()
  await page.keyboard.press('ArrowRight')
  await expect(column(page, 'qualified').locator(`[data-deal="${name}"]`)).toBeVisible()
  await page.keyboard.press('Space')
  expect((await moved).ok()).toBeTruthy()
  await page.reload()
  await expect(column(page, 'qualified').locator(`[data-deal="${name}"]`)).toBeVisible()
  await expect(card(page, name)).toContainText('25%')
})

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))
const isMove = (r: { url(): string }) => r.url().includes('/move')
/** Waits for the dropped card to finish landing, so the next drag grabs the right card. */
const landed = (page: Page) => expect(page.locator('.card.floating')).toHaveCount(0)

test('a second drop stays put while the first drop is still refreshing', async ({ page, request }) => {
  const first = await makeDeal(request, 'new')
  const second = await makeDeal(request, 'new')
  await openBoard(page, second)
  // Every board refresh is slow, and so is the second move's save.
  await page.route('**/api/deals', async (route) => {
    await pause(1500)
    await route.continue()
  })
  let moves = 0
  await page.route('**/api/deals/*/move', async (route) => {
    if (++moves === 2) await pause(3000)
    await route.continue()
  })

  await drop(page, first, column(page, 'qualified').locator('[data-deal]').first(), 0.25)
  await landed(page)
  const firstRefresh = page.waitForResponse((r) => r.url().endsWith('/api/deals'))
  const secondSaved = page.waitForResponse(isMove)
  await dragCard(page, card(page, second), column(page, 'qualified').locator('[data-deal]').first(), 0.25)
  await firstRefresh
  await pause(200)
  expect(await order(page, 'qualified')).toContain(second)
  await secondSaved
})

test('a failed move puts back only its own card', async ({ page, request, consoleErrors }) => {
  const first = await makeDeal(request, 'new')
  const second = await makeDeal(request, 'new')
  await openBoard(page, second)
  // The first move fails slowly; the second saves straight away.
  let moves = 0
  await page.route('**/api/deals/*/move', async (route) => {
    if (++moves > 1) return route.continue()
    await pause(2000)
    await route.fulfill({ status: 500, json: { detail: 'Server error' } })
  })

  const firstFailed = page.waitForResponse((r) => isMove(r) && r.status() === 500)
  await dragCard(page, card(page, first), column(page, 'qualified').locator('[data-deal]').first(), 0.25)
  await landed(page)
  await dragCard(page, card(page, second), column(page, 'qualified').locator('[data-deal]').first(), 0.25)
  await firstFailed
  await expect(page.getByText('Couldn’t move the deal. Try again.')).toBeVisible()
  await expect(column(page, 'new').locator(`[data-deal="${first}"]`)).toBeVisible()
  await expect(column(page, 'qualified').locator(`[data-deal="${second}"]`)).toBeVisible()
  // The failed save is logged by the browser, as expected here.
  consoleErrors.splice(0, consoleErrors.length, ...consoleErrors.filter((e) => !e.includes('500')))
})
