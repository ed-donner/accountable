import { expect, test } from './fixtures'
import { api, row, uniqueName } from './helpers'

test('a record opens from its list with the keyboard', async ({ page, request }) => {
  const name = uniqueName('Keyboard Co')
  await api(request, 'post', '/organizations', { name })
  await page.goto('/organizations')
  await page.getByRole('searchbox').fill(name)
  await page.getByRole('searchbox').focus()
  const link = row(page, name).getByRole('link', { name })
  for (let i = 0; i < 10 && !(await link.evaluate((el) => el === document.activeElement)); i++) {
    await page.keyboard.press('Tab')
  }
  await expect(link).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name })).toBeVisible()
})

test('closing a dialog puts focus back where it was opened', async ({ page, request }) => {
  const name = uniqueName('Focus Co')
  await api(request, 'post', '/organizations', { name })
  await page.goto('/organizations')
  const add = page.getByRole('button', { name: 'New organization' })
  await add.focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(add).toBeFocused()

  await page.getByRole('searchbox').fill(name)
  const actions = row(page, name).getByRole('button', { name: 'Actions' })
  await actions.focus()
  await page.keyboard.press('Enter')
  await page.getByRole('menuitem', { name: 'Edit' }).focus()
  await page.keyboard.press('Enter')
  await page.getByLabel('Industry').fill('Testing')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('dialog')).toBeHidden()
  await expect(actions).toBeFocused()
})

test('each form opens with focus in its first text field', async ({ page, request }) => {
  const contact = await api(request, 'post', '/contacts', { name: uniqueName('Focus contact') })
  const forms = [
    { path: '/organizations', button: 'New organization', field: 'Name' },
    { path: '/contacts', button: 'New contact', field: 'Name' },
    { path: '/deals', button: 'New deal', field: 'Name' },
    { path: `/contacts/${contact.id}`, button: 'Log activity', field: 'Description' },
  ]
  for (const { path, button, field } of forms) {
    await page.goto(path)
    await page.getByRole('button', { name: button }).click()
    await expect(page.getByRole('dialog').getByRole('textbox', { name: field, exact: true })).toBeFocused()
  }
})

test('a pipeline card is a button that opens its deal with Enter', async ({ page }) => {
  await page.goto('/pipeline')
  const card = page.locator('[data-deal="Route planning"]')
  await expect(card).toHaveRole('button')
  await card.focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name: 'Route planning' })).toBeVisible()
})
