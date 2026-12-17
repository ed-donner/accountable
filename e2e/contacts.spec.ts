import { expect, test } from './fixtures'
import { api, firstColumn, pick, rowAction, uniqueName } from './helpers'

async function addContact(page: import('@playwright/test').Page, name: string, status: string) {
  await page.getByRole('button', { name: 'New contact' }).click()
  await page.getByLabel('Name').fill(name)
  await page.getByLabel('Status', { exact: true }).selectOption({ label: status })
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByRole('dialog')).toBeHidden()
}

test('add contacts at each status, filter, search, sort and edit', async ({ page }) => {
  const tag = uniqueName('Zed')
  await page.goto('/contacts')
  await addContact(page, `${tag} Lead`, 'Lead')
  await addContact(page, `${tag} Qualified`, 'Qualified')
  await addContact(page, `${tag} Customer`, 'Customer')

  await page.getByRole('radio', { name: /Customer/ }).click()
  await expect(page).toHaveURL(/status=customer/)
  await page.reload()
  await expect(page.getByRole('radio', { name: /Customer/ })).toHaveAttribute('aria-checked', 'true')
  await expect(page.locator('tbody tr').filter({ hasText: tag })).toHaveCount(1)
  for (const status of await page
    .locator('tbody tr td:last-child')
    .evaluateAll((cells) => cells.map((c) => c.previousElementSibling?.textContent))) {
    expect(status).toBe('Customer')
  }

  await page.getByRole('radio', { name: /All/ }).click()
  await page.getByRole('searchbox').fill(tag.toLowerCase())
  await expect(page.locator('tbody tr')).toHaveCount(3)
  await page.getByRole('columnheader', { name: 'Name' }).getByRole('button').click()
  expect(await firstColumn(page)).toEqual([`${tag} Qualified`, `${tag} Lead`, `${tag} Customer`])

  await rowAction(page, `${tag} Lead`, 'Edit')
  await page.getByLabel('Job title').fill('Buyer')
  await page.getByRole('button', { name: 'Save' }).click()
  await page.reload()
  await page.getByRole('searchbox').fill(tag)
  await expect(page.getByRole('row').filter({ hasText: `${tag} Lead` })).toContainText('Buyer')
})

test('the organization picker types, scrolls and clears', async ({ page }) => {
  const name = uniqueName('Picker Person')
  await page.goto('/contacts')
  await page.getByRole('button', { name: 'New contact' }).click()
  await page.getByLabel('Name').fill(name)
  const picker = page.locator('#contact-org')

  await pick(page, picker, 'cobalt', 'Cobalt Bank')
  await expect(picker).toHaveText('Cobalt Bank')

  await picker.click()
  const list = page.locator('.picker-list')
  const last = page.getByRole('option').last()
  await list.hover()
  await page.mouse.wheel(0, 2000)
  await expect(last).toBeInViewport()
  await last.click()
  await expect(picker).not.toHaveText('Cobalt Bank')

  await picker.click()
  await page.getByRole('option', { name: 'No organization' }).click()
  await expect(picker).toHaveText('No organization')
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByRole('dialog')).toBeHidden()

  await page.getByRole('searchbox').fill(name)
  await page.getByText(name).click()
  await expect(page.getByRole('heading', { name })).toBeVisible()
  await expect(page.getByText('No organization')).toBeVisible()
})

test('the detail page links to the organization', async ({ page }) => {
  await page.goto('/contacts')
  await page.getByRole('searchbox').fill('Rachel Kim')
  await page.getByText('Rachel Kim').click()
  await page.locator('.facts').getByRole('link', { name: 'Cobalt Bank' }).click()
  await expect(page.getByRole('heading', { name: 'Cobalt Bank' })).toBeVisible()
})

test('deleting a contact gives the counts', async ({ page, request }) => {
  const name = uniqueName('Gone Person')
  const org = await api(request, 'post', '/organizations', { name: uniqueName('Gone Co') })
  const contact = await api(request, 'post', '/contacts', { name, organization_id: org.id })
  await api(request, 'post', '/deals', {
    name: uniqueName('Gone deal'),
    organization_id: org.id,
    contact_id: contact.id,
    value: 1000,
  })
  for (const text of ['One', 'Two'])
    await api(request, 'post', '/activities', { type: 'note', description: text, contact_id: contact.id })

  await page.goto('/contacts')
  await page.getByRole('searchbox').fill(name)
  await rowAction(page, name, 'Delete')
  await expect(page.getByRole('alertdialog')).toContainText(
    `Delete ${name}? Their 2 activities will be deleted. Their 1 deal will be kept, with no main contact.`,
  )
  await page.getByRole('button', { name: 'Delete' }).click()
  await expect(page.getByRole('alertdialog')).toBeHidden()
  await page.reload()
  await page.getByRole('searchbox').fill(name)
  await expect(page.getByText('No matches')).toBeVisible()
})
