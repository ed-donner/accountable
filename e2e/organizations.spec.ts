import { test, expect } from './fixtures'
import { row, save, search, uniq } from './helpers'

test('add, find, sort, edit and delete an organization; changes survive a reload (R2, R10–R15, R40, R43)', async ({
  page,
}) => {
  const name = uniq('Acme Test')
  await page.goto('/organizations')
  await expect(page.getByText(/\d+ organizations/)).toBeVisible()

  // Add (R12)
  await page.getByRole('button', { name: 'Add organization' }).click()
  await page.getByLabel('Name').fill(name)
  await page.getByLabel('Website').fill('not a site')
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByText('Enter a website like example.com')).toBeVisible()
  await page.getByLabel('Website').fill('acme-test.com')
  await page.getByLabel('Industry').fill('Software')
  await save(page)

  // Find (R10)
  await search(page, 'Search organizations', name.toUpperCase())
  await expect(page.getByText('1 organization of')).toBeVisible()
  await expect(row(page, name)).toHaveCount(1)

  // Sort (R11)
  await search(page, 'Search organizations', '')
  const heading = page.getByRole('columnheader', { name: 'Name' })
  await heading.getByRole('button').click()
  await expect(heading).toHaveAttribute('aria-sort', 'ascending')
  await heading.getByRole('button').click()
  await expect(heading).toHaveAttribute('aria-sort', 'descending')
  await expect(page).toHaveURL(/sort=-name/)

  // Edit (R13)
  await search(page, 'Search organizations', name)
  await page.getByRole('button', { name: `Edit ${name}` }).click()
  await page.getByLabel('Notes').fill('Met at the trade fair')
  await save(page)

  // A contact at the organization, so the delete has an effect to state.
  await row(page, name).getByRole('cell').first().click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(name)
  await expect(page.getByText('Met at the trade fair')).toBeVisible()
  await page.getByRole('button', { name: 'Add contact' }).click()
  await page.getByLabel('Name').fill(uniq('Org Person'))
  await save(page)

  // Kept after a reload (R2)
  await page.reload()
  await expect(page.getByText('Met at the trade fair')).toBeVisible()
  await expect(page.getByRole('region', { name: 'Contacts' }).getByRole('row')).toHaveCount(2)

  // Delete asks first and says what happens (R14, R43)
  await page.goto('/organizations')
  await search(page, 'Search organizations', name)
  await page.getByRole('button', { name: `Delete ${name}` }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByRole('heading')).toHaveText(`Delete ${name}?`)
  await expect(dialog).toContainText('Its 1 contact will be kept, with no organization.')
  await expect(dialog.getByRole('button', { name: 'Cancel' })).toBeFocused()
  await dialog.getByRole('button', { name: 'Cancel' }).click()
  await expect(row(page, name)).toHaveCount(1)
  await page.getByRole('button', { name: `Delete ${name}` }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Delete' }).click()
  await expect(page.getByText(`No organizations match`)).toBeVisible()
  await page.reload()
  await expect(page.getByText(`No organizations match`)).toBeVisible()
})

test('clicking a row outside its actions opens the record (R13)', async ({ page }) => {
  await page.goto('/organizations')
  const first = page.getByRole('row').nth(1)
  const name = (await first.getByRole('cell').first().textContent())!.trim()
  await first.getByRole('cell').nth(1).click()
  await expect(page).toHaveURL(/\/organizations\/\d+$/)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(name)
  await page.goBack()
  await page.getByRole('button', { name: `Edit ${name}` }).click()
  await expect(page).toHaveURL(/\/organizations(\?.*)?$/)
  await expect(page.getByRole('dialog')).toBeVisible()
})
