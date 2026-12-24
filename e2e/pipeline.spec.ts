import type { Cents, Deal } from '../frontend/src/features/deals/api'
import type { Board } from '../frontend/src/features/pipeline/api'
import type { DashboardData } from '../frontend/src/features/dashboard/api'
import { test, expect } from './fixtures'
import { activityRow, cardOrder, column, dateAt, dragCard, keyboardMove, navigate, openForm, openRecord, save } from './helpers'

function usd(cents: Cents) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(Number(cents) / 100) + ' USD'
}

test('pointer and keyboard pipeline moves, recovery, and dashboard reconciliation', async ({ page, request }) => {
  const seeded = await (await request.get('/api/pipeline')).json() as Board
  for (const deal of seeded.deals.filter((deal) => deal.stage === 'Negotiation')) {
    expect((await request.delete(`/api/deals/${deal.id}`)).ok()).toBe(true)
  }

  await page.goto('/pipeline')
  const name = 'Browser pipeline deal'
  const proposal = column(page, 'Proposal')
  const add = await openForm(page, proposal.getByRole('button', { name: 'Add deal' }), 'Add deal')
  await expect(add.getByLabel('Stage', { exact: true })).toHaveValue('Proposal')
  await expect(add.getByLabel('Probability (%)')).toHaveValue('50')
  await add.getByLabel('Name', { exact: true }).fill(name)
  await add.getByLabel('Organization', { exact: true }).selectOption({ label: 'Northstar Supply' })
  await add.getByLabel('Value (USD)').fill('10000')
  const expected = dateAt(-1)
  await add.getByLabel('Expected close date').fill(expected)
  await save(add)
  await expect(cardOrder(page, 'Proposal')).toHaveText(['Inventory rollout', 'Clinic intake upgrade', name])
  const card = () => page.getByRole('listitem').filter({ has: page.getByRole('link', { name, exact: true }) })
  await expect(card()).toContainText('Overdue')

  await dragCard(page, name, proposal.getByRole('listitem').first(), { y: 0.22 })
  await expect(cardOrder(page, 'Proposal')).toHaveText([name, 'Inventory rollout', 'Clinic intake upgrade'])
  await expect(page.getByText('Saving move…')).toHaveCount(0)
  await page.reload()
  await expect(cardOrder(page, 'Proposal')).toHaveText([name, 'Inventory rollout', 'Clinic intake upgrade'])

  await dragCard(page, name, column(page, 'Negotiation').locator('.stack-end'))
  await expect(cardOrder(page, 'Negotiation')).toHaveText([name])
  await expect(column(page, 'Negotiation')).toContainText('$10,000.00 USD')
  await expect(column(page, 'Negotiation')).toContainText('$7,500.00 USD')
  await expect(page.getByText('Saving move…')).toHaveCount(0)
  await page.reload()
  await expect(cardOrder(page, 'Negotiation')).toHaveText([name])
  await keyboardMove(page, name, ['ArrowLeft', 'ArrowDown'])
  await expect(cardOrder(page, 'Proposal')).toHaveText(['Inventory rollout', name, 'Clinic intake upgrade'])
  await expect(page.getByText('Saving move…')).toHaveCount(0)
  await page.reload()
  await expect(cardOrder(page, 'Proposal')).toHaveText(['Inventory rollout', name, 'Clinic intake upgrade'])

  await openRecord(page, 'Deals', name)
  await expect(page.getByText('50%', { exact: true })).toBeVisible()
  await expect(page.getByText('Overdue', { exact: true })).toBeVisible()
  await expect(activityRow(page, 'Moved from Proposal to Negotiation')).toBeVisible()
  await expect(activityRow(page, 'Moved from Negotiation to Proposal')).toBeVisible()
  await navigate(page, 'Deals')
  await expect(page.getByRole('row').filter({ has: page.getByRole('link', { name, exact: true }) })).toContainText('Overdue')

  await navigate(page, 'Pipeline')
  const baseline = await (await request.get('/api/dashboard')).json() as DashboardData
  let allowFailure: () => void = () => {}
  const failure = new Promise<void>((resolve) => { allowFailure = resolve })
  await page.route('**/api/pipeline/*/move', async (route) => {
    await failure
    await route.fulfill({ status: 503, json: { detail: 'The move could not be saved.' } })
  }, { times: 1 })
  await keyboardMove(page, name, ['ArrowRight', 'ArrowRight', 'Home'])
  await expect(cardOrder(page, 'Won').first()).toHaveText(name)
  await expect(page.getByText('Saving move…')).toBeVisible()
  const optimisticRevenue = Number(baseline.totals.expected_cents) - 500_000
  await expect(page.getByLabel('Pipeline totals')).toContainText(usd(optimisticRevenue))
  allowFailure()
  await expect(page.getByRole('alert')).toContainText('The move could not be saved.')
  await expect(cardOrder(page, 'Proposal')).toHaveText(['Inventory rollout', name, 'Clinic intake upgrade'])
  await expect(page.getByLabel('Pipeline totals')).toContainText(usd(baseline.totals.expected_cents))
  await page.getByRole('button', { name: 'Retry move' }).click()
  await expect(cardOrder(page, 'Won').first()).toHaveText(name)
  await expect(page.getByText('Saving move…')).toHaveCount(0)

  await navigate(page, 'Dashboard')
  await expect(page.getByRole('region', { name: 'Open pipeline', exact: true })).toContainText(usd(Number(baseline.totals.open_value_cents) - 1_000_000))
  await expect(page.getByRole('region', { name: 'Expected revenue' })).toContainText(usd(optimisticRevenue))
  const wonMonth = dateAt(0).slice(0, 7)
  const priorMonth = baseline.won_months.find((month) => month.month === wonMonth)!
  const sales = page.getByRole('region', { name: 'Monthly Won sales' })
  await sales.getByLabel('Won sales month').selectOption(wonMonth)
  await expect(sales.getByRole('status')).toContainText(usd(Number(priorMonth.value_cents) + 1_000_000))
  await expect(sales.getByRole('status')).toContainText(priorMonth.count + 1 === 1 ? '1 deal won' : `${priorMonth.count + 1} deals won`)
  await expect(page.getByRole('region', { name: 'Recent activity' }).getByText('Moved from Proposal to Won')).toBeVisible()

  await openRecord(page, 'Deals', name)
  const editor = await openForm(page, page.getByRole('button', { name: `Edit ${name}` }), 'Edit deal')
  const actual = editor.getByLabel('Actual close date')
  await expect(actual).toHaveValue(dateAt(0))
  await expect(editor.getByLabel('Probability (%)')).toHaveValue('100')
  const corrected = dateAt(-365)
  await actual.fill(corrected)
  await save(editor)
  await navigate(page, 'Dashboard')
  await sales.getByLabel('Won sales month').selectOption(corrected.slice(0, 7))
  await expect(sales.getByRole('status')).toContainText('$10,000.00 USD')
  await expect(sales.getByRole('status')).toContainText('1 deal won')

  await openRecord(page, 'Deals', name)
  const reopen = await openForm(page, page.getByRole('button', { name: `Edit ${name}` }), 'Edit deal')
  await reopen.getByLabel('Stage', { exact: true }).selectOption('Proposal')
  await expect(reopen.getByLabel('Expected close date')).toHaveValue(expected)
  await save(reopen)
  await expect(activityRow(page, 'Moved from Won to Proposal')).toBeVisible()
  const records = await (await request.get('/api/deals')).json() as Deal[]
  expect(records.find((deal) => deal.name === name)).toMatchObject({
    stage: 'Proposal', probability_bps: 5000, expected_close_date: expected, actual_close_date: null,
  })
  await navigate(page, 'Dashboard')
  await expect(page.getByRole('region', { name: 'Open pipeline', exact: true })).toContainText(usd(baseline.totals.open_value_cents))
  await expect(page.getByRole('region', { name: 'Expected revenue' })).toContainText(usd(baseline.totals.expected_cents))
  await expect(sales.getByLabel('Won sales month').locator(`option[value="${corrected.slice(0, 7)}"]`)).toHaveCount(0)
})

test('pipeline accepts drops across the column and cancels drops between columns', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/pipeline')
  const name = 'Inventory rollout'
  const qualified = column(page, 'Qualified')

  // The pointer is outside the card but inside the column's right padding.
  await dragCard(page, name, qualified.getByRole('listitem').nth(1), { x: 1.03, y: 0.22 })
  await expect(cardOrder(page, 'Qualified')).toHaveText(['Guest services rollout', name, 'Renewal and expansion'])
  await expect(page.getByText('Saving move…')).toHaveCount(0)

  await dragCard(page, name, qualified.getByRole('button', { name: 'Add deal' }))
  await expect(cardOrder(page, 'Qualified')).toHaveText(['Guest services rollout', 'Renewal and expansion', name])
  await expect(page.getByText('Saving move…')).toHaveCount(0)

  await dragCard(page, name, column(page, 'Negotiation'), { x: 1.02, y: 0.22 })
  await expect(cardOrder(page, 'Negotiation')).toHaveText(['Production reporting'])
  await expect(cardOrder(page, 'Qualified')).toHaveText(['Guest services rollout', 'Renewal and expansion', name])

  await dragCard(page, name, qualified, { y: 0.01 })
  await expect(cardOrder(page, 'Qualified')).toHaveText([name, 'Guest services rollout', 'Renewal and expansion'])
  await expect(page.getByText('Saving move…')).toHaveCount(0)
  await page.reload()
  await expect(cardOrder(page, 'Qualified')).toHaveText([name, 'Guest services rollout', 'Renewal and expansion'])
})
