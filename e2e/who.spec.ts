import { expect, test } from './fixtures'
import { api, isoDay, pick, uniqueName } from './helpers'
import { SAM, authHeaders } from './token'

const ADDED_BY_ADA = 'Added by Ada Tester'
const BY_SAM_THEN_ADA = 'Added by Sam Roy · Last changed by Ada Tester'

/** An API client signed in as Sam Roy. */
const asSam = (playwright: import('@playwright/test').PlaywrightWorkerArgs['playwright'], baseURL: string) =>
  playwright.request.newContext({ baseURL, extraHTTPHeaders: authHeaders(SAM) })

test('a record made in the browser shows who added it', async ({ page }) => {
  const org = uniqueName('Who Co')
  await page.goto('/organizations')
  await page.getByRole('button', { name: 'New organization' }).click()
  await page.getByLabel('Name').fill(org)
  await page.getByRole('button', { name: 'Save' }).click()
  await page.getByRole('link', { name: org }).click()
  await expect(page.getByText(ADDED_BY_ADA)).toBeVisible()

  const contact = uniqueName('Who Person')
  await page.goto('/contacts')
  await page.getByRole('button', { name: 'New contact' }).click()
  await page.getByLabel('Name').fill(contact)
  await page.getByRole('button', { name: 'Save' }).click()
  await page.getByRole('link', { name: contact }).click()
  await expect(page.getByText(ADDED_BY_ADA)).toBeVisible()

  const deal = uniqueName('Who deal')
  await page.goto('/deals')
  await page.getByRole('button', { name: 'New deal' }).click()
  await page.getByLabel('Name').fill(deal)
  await pick(page, page.locator('#deal-org'), 'atlas', 'Atlas Manufacturing')
  await page.getByLabel('Value (USD)').fill('1000')
  await page.getByRole('button', { name: 'Save' }).click()
  await page.getByRole('link', { name: deal }).click()
  await expect(page.getByText(ADDED_BY_ADA)).toBeVisible()
})

test('a record made by Sam and edited in the browser shows both names', async ({ page, playwright, baseURL }) => {
  const sam = await asSam(playwright, baseURL!)
  const org = await api(sam, 'post', '/organizations', { name: uniqueName('Sam Co') })
  const contact = await api(sam, 'post', '/contacts', { name: uniqueName('Sam Person') })
  const deal = await api(sam, 'post', '/deals', { name: uniqueName('Sam deal'), organization_id: org.id, value: 500 })

  for (const [path, record] of [
    ['organizations', org],
    ['contacts', contact],
    ['deals', deal],
  ] as const) {
    await page.goto(`/${path}/${record.id}`)
    await expect(page.getByText('Added by Sam Roy', { exact: true })).toBeVisible()
    await page.getByRole('button', { name: 'Edit' }).click()
    await page.getByLabel('Name').fill(`${record.name} edited`)
    await page.getByRole('button', { name: 'Save' }).click()
    await expect(page.getByRole('dialog')).toBeHidden()
    await expect(page.getByText(BY_SAM_THEN_ADA, { exact: true })).toBeVisible()
  }
  await sam.dispose()
})

test('an activity shows who added it in the timeline, and the stage change shows nobody', async ({
  page,
  request,
  playwright,
  baseURL,
}) => {
  const sam = await asSam(playwright, baseURL!)
  const org = await api(request, 'post', '/organizations', { name: uniqueName('Timeline Co') })
  const deal = await api(request, 'post', '/deals', {
    name: uniqueName('Timeline deal'),
    organization_id: org.id,
    value: 500,
    stage: 'new',
  })
  const note = uniqueName('Sam’s note')
  await api(sam, 'post', '/activities', { type: 'note', description: note, deal_id: deal.id })
  await api(sam, 'post', `/deals/${deal.id}/move`, { stage: 'qualified', position: 0 })
  await api(request, 'put', `/deals/${deal.id}`, {
    name: deal.name,
    organization_id: org.id,
    value: 500,
    stage: 'qualified',
  })

  await page.goto(`/deals/${deal.id}`)
  const timeline = page.getByRole('list', { name: 'Timeline' }).getByRole('listitem')
  await expect(timeline.filter({ hasText: note })).toContainText('Added by Sam Roy')
  await expect(timeline.filter({ hasText: 'Moved from' })).not.toContainText('Added by')
  await sam.dispose()
})

test('an activity changed by someone else shows both names', async ({ page, request, playwright, baseURL }) => {
  const sam = await asSam(playwright, baseURL!)
  const contact = await api(request, 'post', '/contacts', { name: uniqueName('Done Person') })
  const text = uniqueName('Follow up')
  const activity = await api(request, 'post', '/activities', {
    type: 'call',
    description: text,
    contact_id: contact.id,
    follow_up_date: isoDay(2),
  })
  await api(sam, 'put', `/activities/${activity.id}`, { done: true })
  await page.goto(`/contacts/${contact.id}`)
  await expect(page.getByRole('listitem').filter({ hasText: text })).toContainText(
    'Added by Ada Tester · Last changed by Sam Roy',
  )
  await sam.dispose()
})

test('a sample-data record shows Sample data', async ({ page }) => {
  await page.goto('/organizations')
  await page.getByRole('link', { name: 'Granite Works' }).click()
  await expect(page.getByText('Added by Sample data', { exact: true })).toBeVisible()
})
