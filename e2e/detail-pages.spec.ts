import { test, expect } from './fixtures'
import { apiGet } from './helpers'

interface Org {
  id: number
  name: string
  contacts: { name: string }[]
  deals: { name: string }[]
}
interface Contact {
  id: number
  name: string
  organization_name: string | null
  organization_id: number | null
}

test('an organization shows its contacts and deals', async ({ page }) => {
  const orgs = await apiGet<{ id: number; contact_count: number; deal_count: number }[]>(page, '/organizations')
  const target = orgs.find((o) => o.contact_count > 0 && o.deal_count > 0)!
  const org = await apiGet<Org>(page, `/organizations/${target.id}`)
  await page.goto(`/organizations/${org.id}`)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(org.name)
  await expect(page.getByRole('region', { name: 'Contacts' })).toContainText(org.contacts[0].name)
  await expect(page.getByRole('region', { name: 'Deals' })).toContainText(org.deals[0].name)
  await page.getByRole('region', { name: 'Contacts' }).getByRole('link', { name: org.contacts[0].name }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(org.contacts[0].name)
})

test('a contact shows their organization and deals; a deal shows its details', async ({ page }) => {
  const contacts = await apiGet<Contact[]>(page, '/contacts')
  const deals = await apiGet<{ contact_id: number | null; name: string; id: number }[]>(page, '/deals')
  const d = deals.find((x) => x.contact_id && contacts.find((c) => c.id === x.contact_id)?.organization_id)!
  const c = contacts.find((x) => x.id === d.contact_id)!
  await page.goto(`/contacts/${c.id}`)
  await expect(page.getByRole('region', { name: 'Details' })).toContainText(c.organization_name!)
  await expect(page.getByRole('region', { name: 'Deals' })).toContainText(d.name)
  await page.getByRole('region', { name: 'Deals' }).getByRole('link', { name: d.name }).first().click()
  await expect(page).toHaveURL(/\/deals\/\d+$/)
  const details = page.getByRole('region', { name: 'Details' })
  await expect(details).toContainText(c.name)
  await expect(details).toContainText('USD')
  await expect(details).toContainText('%')
  await expect(page.getByRole('link', { name: 'Deals' }).first()).toBeVisible()
})

test.describe('a missing record', () => {
  // The browser itself logs the 404 the page asks for; nothing else may appear.
  test.use({ allowConsole: [/status of 404/] })
  test('shows a not-found page', async ({ page }) => {
    await page.goto('/deals/999999')
    await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible()
  })
})
