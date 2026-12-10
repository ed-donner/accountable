import type { APIRequestContext, Locator, Page } from '@playwright/test'
import { expect } from './fixtures'

let counter = 0

/** A name no other test or run will use. */
export const uniqueName = (prefix: string) => `${prefix} ${Date.now().toString(36)}${(counter++).toString(36)}`

/** Calls the test backend through the frontend's proxy. */
export async function api<T = any>(request: APIRequestContext, method: 'get' | 'post' | 'put' | 'delete', path: string, data?: object): Promise<T> {
  const response = await request[method](`/api${path}`, { data })
  expect(response.ok(), await response.text()).toBeTruthy()
  return response.status() === 204 ? (undefined as T) : response.json()
}

/** The table row containing this text. */
export const row = (page: Page, text: string) => page.getByRole('row').filter({ hasText: text })

/** Opens a row's actions menu and chooses Edit or Delete. */
export async function rowAction(page: Page, text: string, action: 'Edit' | 'Delete') {
  await row(page, text).getByRole('button', { name: 'Actions' }).click()
  await page.getByRole('menuitem', { name: action }).click()
}

/** Text of the first cell of each body row. */
export const firstColumn = (page: Page) => page.locator('tbody tr td:first-child').allTextContents()

/** Opens a picker and chooses an option by typing part of its name. */
export async function pick(page: Page, picker: Locator, search: string, option: string | RegExp) {
  await picker.click()
  await page.getByPlaceholder('Type to search').fill(search)
  await page.getByRole('option', { name: option }).first().click()
}

/** Drags with stepped mouse moves, so dnd-kit's pointer sensor follows. */
export async function dragCard(page: Page, card: Locator, target: Locator, offsetY = 0.5) {
  const from = (await card.boundingBox())!
  const to = (await target.boundingBox())!
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2)
  await page.mouse.down()
  await page.mouse.move(from.x + from.width / 2 + 8, from.y + from.height / 2 + 8, { steps: 4 })
  await page.mouse.move(to.x + to.width / 2, to.y + to.height * offsetY, { steps: 20 })
  await page.mouse.move(to.x + to.width / 2, to.y + to.height * offsetY + 2, { steps: 4 })
  await page.mouse.up()
}

/** Local `YYYY-MM-DD`, `days` from today. */
export function isoDay(days = 0) {
  const d = new Date()
  d.setDate(d.getDate() + days)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** A whole-dollar amount from text such as "$989,000". */
export const dollars = async (locator: Locator) => Number((await locator.textContent())!.replace(/[^0-9]/g, ''))

/** The board's card for a deal. */
export const boardCard = (page: Page, name: string) => page.locator(`[data-deal="${name}"]`)

/** Drags a deal's card to the top of a pipeline column and waits for the move to save. */
export async function dragToColumn(page: Page, name: string, stage: string) {
  await page.goto('/pipeline')
  await expect(boardCard(page, name)).toBeVisible()
  const column = page.locator(`[data-stage="${stage}"]`)
  const target = (await column.locator('[data-deal]').count()) ? column.locator('[data-deal]').first() : column
  const moved = page.waitForResponse((r) => r.url().includes('/move') && r.request().method() === 'POST')
  await dragCard(page, boardCard(page, name), target, 0.25)
  expect((await moved).ok()).toBeTruthy()
}

/** A new organization, contact and deal, made through the API. */
export async function makeDealWithContact(request: APIRequestContext, stage = 'qualified', value = 10000) {
  const org = await api(request, 'post', '/organizations', { name: uniqueName('Test Co') })
  const contact = await api(request, 'post', '/contacts', { name: uniqueName('Test Person'), organization_id: org.id, status: 'lead' })
  const deal = await api(request, 'post', '/deals', { name: uniqueName('Test deal'), organization_id: org.id, contact_id: contact.id, value, stage })
  return { org, contact, deal }
}
