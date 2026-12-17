import { expect, test } from './fixtures'
import { api, pick, row, rowAction, uniqueName } from './helpers'

const values = (page: import('@playwright/test').Page, column: number) =>
  page.locator(`tbody tr td:nth-child(${column})`).allTextContents()

test('add, search, sort and edit a deal', async ({ page }) => {
  const name = uniqueName('Big deal')
  await page.goto('/deals')
  await page.getByRole('button', { name: 'New deal' }).click()
  await page.getByLabel('Name').fill(name)
  await pick(page, page.locator('#deal-org'), 'atlas', 'Atlas Manufacturing')
  await pick(page, page.locator('#deal-contact'), 'dana', /Dana Whitfield/)
  await page.getByLabel('Value (USD)').fill('12345')
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByRole('dialog')).toBeHidden()

  await page.getByRole('searchbox').fill(name)
  await expect(row(page, name)).toContainText('$12,345')
  await expect(row(page, name)).toContainText('10%')
  await page.getByRole('searchbox').fill('')

  const money = (s: string) => Number(s.replace(/[$,]/g, ''))
  await page.getByRole('columnheader', { name: 'Value' }).getByRole('button').click()
  const ascending = (await values(page, 5)).map(money)
  expect(ascending).toEqual([...ascending].sort((a, b) => a - b))
  await page.getByRole('columnheader', { name: 'Value' }).getByRole('button').click()
  const descending = (await values(page, 5)).map(money)
  expect(descending).toEqual([...descending].sort((a, b) => b - a))

  await page.getByRole('columnheader', { name: 'Close date' }).getByRole('button').click()
  await expect(page.getByRole('columnheader', { name: 'Close date' })).toHaveAttribute('aria-sort', 'ascending')
  const dates = (await values(page, 8)).map((d) => new Date(d.replace('Late', '')).getTime())
  expect(dates).toEqual([...dates].sort((a, b) => a - b))

  await page.getByRole('searchbox').fill(name)
  await rowAction(page, name, 'Edit')
  await page.getByLabel('Stage').selectOption({ label: 'Proposal' })
  await expect(page.getByLabel('Probability (%)')).toHaveValue('50')
  await page.getByRole('button', { name: 'Save' }).click()
  await page.reload()
  await page.getByRole('searchbox').fill(name)
  await expect(row(page, name)).toContainText('Proposal')
  await expect(row(page, name)).toContainText('50%')
})

test('a value over $1 trillion is refused in the form', async ({ page }) => {
  await page.goto('/deals')
  await page.getByRole('button', { name: 'New deal' }).click()
  await page.getByLabel('Name').fill(uniqueName('Huge deal'))
  await pick(page, page.locator('#deal-org'), 'atlas', 'Atlas Manufacturing')
  await page.getByLabel('Value (USD)').fill('100000000000000000000')
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByRole('dialog')).toContainText('Enter a whole number of dollars, from $0 to $1 trillion.')
})

test('a late deal shows Late', async ({ page }) => {
  await page.goto('/deals')
  await expect(row(page, 'Compliance suite').getByText('Late', { exact: true })).toBeVisible()
})

test('the detail page links to the organization and the contact', async ({ page }) => {
  await page.goto('/deals')
  await page.getByText('Customer onboarding').click()
  const facts = page.locator('.facts')
  await expect(facts.getByRole('link', { name: 'Cobalt Bank' })).toBeVisible()
  await facts.getByRole('link', { name: 'David Mensah' }).click()
  await expect(page.getByRole('heading', { name: 'David Mensah' })).toBeVisible()
})

test('deleting a deal gives its message', async ({ page, request }) => {
  const name = uniqueName('Doomed deal')
  const org = await api(request, 'post', '/organizations', { name: uniqueName('Doomed Co') })
  const deal = await api(request, 'post', '/deals', { name, organization_id: org.id, value: 500 })
  await api(request, 'post', '/activities', { type: 'call', description: 'Called', deal_id: deal.id })
  await page.goto('/deals')
  await page.getByRole('searchbox').fill(name)
  await rowAction(page, name, 'Delete')
  await expect(page.getByRole('alertdialog')).toContainText(
    `Delete ${name}? Its 1 activity and its stage history will be deleted.`,
  )
  await page.getByRole('button', { name: 'Delete' }).click()
  await expect(page.getByRole('alertdialog')).toBeHidden()
  await page.reload()
  await page.getByRole('searchbox').fill(name)
  await expect(page.getByText('No matches')).toBeVisible()
})
