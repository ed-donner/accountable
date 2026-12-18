import type { Page } from '@playwright/test'
import { expect, test } from './fixtures'
import { api, uniqueName } from './helpers'

const box = (page: Page) => page.getByRole('combobox', { name: 'Search' })
const panel = (page: Page) => page.getByRole('listbox')

/** A shared word no seeded record uses, so every search finds only what the test made. */
const word = () => uniqueName('Zxq').replace(/ /g, '')

async function makeRecords(request: import('@playwright/test').APIRequestContext) {
  const tag = word()
  const org = await api(request, 'post', '/organizations', { name: `${tag} Holdings`, industry: 'Mining' })
  const contact = await api(request, 'post', '/contacts', { name: `${tag} Person`, organization_id: org.id })
  const deal = await api(request, 'post', '/deals', {
    name: `${tag} Deal`,
    organization_id: org.id,
    value: 900,
    stage: 'proposal',
  })
  return { tag, org, contact, deal }
}

test('part of a name, in capitals, finds an organization, a contact and a deal, and choosing opens the page', async ({
  page,
  request,
}) => {
  const { tag, org, contact, deal } = await makeRecords(request)
  const cases = [
    { group: 'Organizations', typed: 'HOLD', option: `${tag} Holdings`, url: `/organizations/${org.id}` },
    { group: 'Contacts', typed: 'PERS', option: `${tag} Person`, url: `/contacts/${contact.id}` },
    { group: 'Deals', typed: 'DEA', option: `${tag} Deal`, url: `/deals/${deal.id}` },
  ]
  for (const { group, typed, option, url } of cases) {
    await page.goto('/')
    await box(page).fill(`${tag.toUpperCase()} ${typed}`)
    const result = panel(page).getByRole('option', { name: new RegExp(option) })
    await expect(result).toBeVisible()
    await expect(panel(page).getByText(group, { exact: true })).toBeVisible()
    await result.click()
    await expect(page).toHaveURL(url)
    await expect(page.getByRole('heading', { level: 1, name: option })).toBeVisible()
    await expect(panel(page)).toHaveCount(0)
  }
})

test('a shared name shows all three groups, and the keyboard works', async ({ page, request }) => {
  const { tag, deal } = await makeRecords(request)
  await page.goto('/deals')
  await box(page).fill(tag)
  await expect(panel(page).getByRole('option')).toHaveCount(3)
  const groups = await panel(page).locator('[cmdk-group-heading]').allTextContents()
  expect(groups).toEqual(['Organizations', 'Contacts', 'Deals'])
  await expect(panel(page).getByRole('option', { name: /Deal/ })).toContainText('Proposal')

  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(`/deals/${deal.id}`)
  await expect(panel(page)).toHaveCount(0)

  await box(page).click()
  await expect(panel(page)).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(panel(page)).toHaveCount(0)
  await expect(box(page)).toHaveValue(tag)
})

test('nothing matching says No matches, and the box is on every page', async ({ page }) => {
  for (const path of ['/', '/organizations', '/contacts', '/deals', '/pipeline']) {
    await page.goto(path)
    await box(page).fill('zzzz')
    await expect(page.getByText('No matches')).toBeVisible()
  }
})

test('the tables’ own search boxes still filter only their table', async ({ page, request }) => {
  const { tag } = await makeRecords(request)
  await page.goto('/organizations')
  await page.getByRole('searchbox').fill(tag)
  await expect(page.locator('tbody tr')).toHaveCount(1)
  await expect(panel(page)).toHaveCount(0)
  await expect(box(page)).toHaveValue('')
})
