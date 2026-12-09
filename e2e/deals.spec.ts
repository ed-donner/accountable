import { test, expect } from './fixtures'
import { apiGet, chooseOption, row, save, search, uniq } from './helpers'

interface Deal {
  id: number
  name: string
  is_late: boolean
}

test('add, find, sort, edit and delete a deal; changes survive a reload (R2, R10–R14, R22, R42)', async ({ page }) => {
  const name = uniq('Scanner Test')
  await page.goto('/deals')
  await page.getByRole('button', { name: 'Add deal' }).click()
  await page.getByLabel('Name').fill(name)
  await page.getByLabel('Value (USD)').fill('48500')
  await chooseOption(page, 'Main contact')
  await save(page)

  await search(page, 'Search deals', name)
  await expect(row(page, name)).toContainText('$48,500 USD')
  await expect(row(page, name)).toContainText('New')
  await expect(row(page, name)).toContainText('10%')
  // The organization was filled in from the contact (R25)
  await expect(row(page, name).getByRole('cell').nth(1)).not.toHaveText('—')

  await page.getByRole('columnheader', { name: 'Value' }).getByRole('button').click()
  await expect(page).toHaveURL(/sort=/)

  await page.getByRole('button', { name: `Edit ${name}` }).click()
  await page.getByLabel('Value (USD)').fill('50000')
  await save(page)
  await page.reload()
  await expect(row(page, name)).toContainText('$50,000 USD')

  await page.getByRole('button', { name: `Delete ${name}` }).click()
  await expect(page.getByRole('dialog')).toContainText('It has no activities.')
  await page.getByRole('dialog').getByRole('button', { name: 'Delete' }).click()
  await expect(page.getByText('No deals match')).toBeVisible()
})

test('changing the stage in the edit form updates stage and probability in the table (R31)', async ({ page }) => {
  const name = uniq('Stage Test')
  await page.goto('/deals')
  await page.getByRole('button', { name: 'Add deal' }).click()
  await page.getByLabel('Name').fill(name)
  await page.getByLabel('Value (USD)').fill('10000')
  await save(page)
  await search(page, 'Search deals', name)
  await page.getByRole('button', { name: `Edit ${name}` }).click()
  await page.getByRole('dialog').getByRole('combobox', { name: 'Stage' }).selectOption('negotiation')
  await save(page)
  await expect(row(page, name)).toContainText('Negotiation')
  await expect(row(page, name)).toContainText('75%')
  await expect(row(page, name)).toContainText('$7,500 USD')
})

test('late deals are marked in the table (R17)', async ({ page }) => {
  const late = (await apiGet<Deal[]>(page, '/deals')).filter((d) => d.is_late)
  expect(late.length).toBeGreaterThan(0)
  await page.goto('/deals')
  await search(page, 'Search deals', late[0].name)
  await expect(row(page, late[0].name).first()).toContainText('Late')
})
