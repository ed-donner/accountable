import { expect, test } from './fixtures'
import { api, firstColumn, rowAction, uniqueName } from './helpers'

test('add, search, sort, edit and keep an organization', async ({ page }) => {
  const name = uniqueName('Aardvark Holdings')
  await page.goto('/organizations')
  await page.getByRole('button', { name: 'New organization' }).click()
  await page.getByLabel('Name').fill(name)
  await page.getByLabel('Industry').fill('Insurance')
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByRole('dialog')).toBeHidden()

  await page.getByRole('searchbox').fill(name.toUpperCase())
  await expect(page.locator('tbody tr')).toHaveCount(1)
  await page.getByRole('searchbox').fill('')

  const heading = page.getByRole('columnheader', { name: 'Name' })
  await heading.getByRole('button').click()
  await expect(heading).toHaveAttribute('aria-sort', 'descending')
  const descending = await firstColumn(page)
  expect(descending).toEqual([...descending].sort((a, b) => b.localeCompare(a)))
  await heading.getByRole('button').click()
  await expect(heading).toHaveAttribute('aria-sort', 'ascending')
  const ascending = await firstColumn(page)
  expect(ascending).toEqual([...ascending].sort((a, b) => a.localeCompare(b)))

  await rowAction(page, name, 'Edit')
  await page.getByLabel('Industry').fill('Reinsurance')
  await page.getByRole('button', { name: 'Save' }).click()
  await page.reload()
  await expect(page.getByRole('row').filter({ hasText: name })).toContainText('Reinsurance')
})

test('the website is a link in the table', async ({ page }) => {
  await page.goto('/organizations')
  const link = page
    .getByRole('row')
    .filter({ hasText: 'Cobalt Bank' })
    .getByRole('link', { name: 'cobalt-bank.example' })
  await expect(link).toHaveAttribute('href', 'https://cobalt-bank.example')
})

test('the detail page shows its contacts and deals', async ({ page }) => {
  await page.goto('/organizations')
  await page.getByRole('row').filter({ hasText: 'Cobalt Bank' }).getByText('Cobalt Bank').click()
  await expect(page.getByRole('heading', { name: 'Cobalt Bank' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Rachel Kim' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Customer onboarding' })).toBeVisible()
})

test('deleting an organization with no deals keeps its contacts', async ({ page, request }) => {
  const name = uniqueName('Empty Co')
  const org = await api(request, 'post', '/organizations', { name })
  const contact = await api(request, 'post', '/contacts', { name: uniqueName('Kept Person'), organization_id: org.id })
  await page.goto('/organizations')
  await rowAction(page, name, 'Delete')
  await expect(page.getByRole('alertdialog')).toContainText(
    `Delete ${name}? Its 1 contact will be kept, with no organization.`,
  )
  await page.getByRole('button', { name: 'Delete' }).click()
  await expect(page.getByRole('alertdialog')).toBeHidden()
  await page.reload()
  await expect(page.getByRole('row').filter({ hasText: name })).toHaveCount(0)
  await page.goto(`/contacts/${contact.id}`)
  await expect(page.getByText('No organization')).toBeVisible()
})

test('deleting an organization with deals is refused', async ({ page }) => {
  await page.goto('/organizations')
  await rowAction(page, 'Cobalt Bank', 'Delete')
  const dialog = page.getByRole('alertdialog')
  await expect(dialog).toContainText(/Cobalt Bank has \d+ deals\. Move or delete them before deleting Cobalt Bank\./)
  await expect(dialog.getByRole('button', { name: 'Delete' })).toHaveCount(0)
  await dialog.getByRole('button', { name: 'Close' }).click()
  await page.reload()
  await expect(page.getByRole('row').filter({ hasText: 'Cobalt Bank' })).toHaveCount(1)
})
