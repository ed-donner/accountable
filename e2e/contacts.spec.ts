import { test, expect } from './fixtures'
import { apiGet, chooseOption, row, save, search, uniq } from './helpers'

test('add, find, edit and delete a contact; changes survive a reload (R2, R10–R14, R41)', async ({ page }) => {
  const name = uniq('Casey Test')
  await page.goto('/contacts')
  await page.getByRole('button', { name: 'Add contact' }).click()
  await page.getByLabel('Name').fill(name)
  await page.getByLabel('Email').fill('casey@')
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByText('Enter an email like name@example.com')).toBeVisible()
  await page.getByLabel('Email').fill('casey@example.com')
  await page.getByLabel('Job title').fill('Buyer')
  await chooseOption(page, 'Organization')
  await save(page)

  await search(page, 'Search contacts', name)
  await expect(row(page, name)).toContainText('Lead')
  await page.getByRole('button', { name: `Edit ${name}` }).click()
  await page.getByRole('dialog').getByRole('combobox', { name: 'Status' }).selectOption('qualified')
  await save(page)
  await page.reload()
  await expect(row(page, name)).toContainText('Qualified')

  await page.getByRole('button', { name: `Delete ${name}` }).click()
  await expect(page.getByRole('dialog')).toContainText('They have no activities of their own.')
  await page.getByRole('dialog').getByRole('button', { name: 'Delete' }).click()
  await expect(page.getByText('No contacts match')).toBeVisible()
})

test('the status filter shows counts and filters the table (R16)', async ({ page }) => {
  const counts = await apiGet<Record<string, number>>(page, '/contacts/status-counts')
  await page.goto('/contacts')
  const filter = page.getByRole('group', { name: 'Filter by status' })
  for (const [label, key] of [
    ['Lead', 'lead'],
    ['Qualified', 'qualified'],
    ['Customer', 'customer'],
  ]) {
    const button = filter.getByRole('button', { name: new RegExp(`^${label}`) })
    await expect(button).toContainText(String(counts[key]))
    await button.click()
    await expect(button).toHaveAttribute('aria-pressed', 'true')
    await expect(page.getByText(new RegExp(`^${counts[key]} ${label.toLowerCase()}s?$`))).toBeVisible()
    const statuses = await page.getByRole('row').locator('td:nth-child(6)').allTextContents()
    expect(new Set(statuses)).toEqual(new Set([label]))
  }
  await page.reload()
  await expect(filter.getByRole('button', { name: /^Customer/ })).toHaveAttribute('aria-pressed', 'true')
})
