import { expect, test } from './fixtures'
import { api, dragToColumn, isoDay, makeDealWithContact, uniqueName } from './helpers'

test('log a call with a follow-up, then mark it done on the dashboard', async ({ page, request }) => {
  const contact = await api(request, 'post', '/contacts', { name: uniqueName('Caller') })
  const text = uniqueName('Call about renewal')
  await page.goto(`/contacts/${contact.id}`)
  await page.getByRole('button', { name: 'Log activity' }).click()
  await page.getByRole('radio', { name: 'Call' }).click()
  await page.getByLabel('Description').fill(text)
  await page.getByLabel('Follow-up date').fill(isoDay(3))
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByRole('dialog')).toBeHidden()
  await expect(page.getByRole('list', { name: 'Timeline' }).getByRole('listitem').first()).toContainText(text)

  await page.goto('/')
  const item = page.getByRole('list', { name: 'Next 7 days' }).getByTestId('follow-up').filter({ hasText: text })
  await expect(item).toContainText(contact.name)
  await item.getByRole('checkbox').check()
  await expect(item).toHaveCount(0)

  await page.goto(`/contacts/${contact.id}`)
  const entry = page.getByRole('list', { name: 'Timeline' }).getByRole('listitem').filter({ hasText: text })
  await expect(entry.getByRole('checkbox')).toBeChecked()
  await expect(entry).toContainText('Done')
})

test('a note on a deal shows in its timeline and its main contact’s', async ({ page, request }) => {
  const { deal, contact } = await makeDealWithContact(request)
  const text = uniqueName('Pricing note')
  await page.goto(`/deals/${deal.id}`)
  await page.getByRole('button', { name: 'Log activity' }).click()
  await page.getByRole('radio', { name: 'Note' }).click()
  await page.getByLabel('Description').fill(text)
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByRole('list', { name: 'Timeline' })).toContainText(text)

  await page.goto(`/contacts/${contact.id}`)
  const entry = page.getByRole('list', { name: 'Timeline' }).getByRole('listitem').filter({ hasText: text })
  await expect(entry.getByRole('link', { name: deal.name })).toBeVisible()
})

test('a stage change made by dragging shows in the timeline and recent activity', async ({ page, request }) => {
  const { deal } = await makeDealWithContact(request, 'qualified')
  await dragToColumn(page, deal.name, 'proposal')
  await page.goto(`/deals/${deal.id}`)
  await expect(page.getByRole('list', { name: 'Timeline' }).getByRole('listitem').first()).toHaveText(
    /Moved from Qualified to Proposal/,
  )

  await page.goto('/')
  const recent = page.getByRole('region', { name: 'Recent activity' })
  const latest = recent.locator('tbody tr').filter({ hasText: deal.name })
  await expect(latest.getByLabel('Moved from Qualified to Proposal')).toBeVisible()
})

test('edit and delete an activity', async ({ page, request }) => {
  const contact = await api(request, 'post', '/contacts', { name: uniqueName('Editable') })
  await api(request, 'post', '/activities', { type: 'call', description: 'First draft', contact_id: contact.id })
  await page.goto(`/contacts/${contact.id}`)
  await page.getByRole('button', { name: 'Edit activity' }).click()
  await page.getByLabel('Description').fill('Second draft')
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByRole('list', { name: 'Timeline' })).toContainText('Second draft')

  await page.getByRole('button', { name: 'Delete activity' }).click()
  await expect(page.getByRole('alertdialog')).toContainText('Delete this call?')
  await page.getByRole('button', { name: 'Delete' }).click()
  await expect(page.getByText('Nothing here yet')).toBeVisible()
  await page.reload()
  await expect(page.getByText('Nothing here yet')).toBeVisible()
})
