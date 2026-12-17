import type { APIRequestContext, Locator, Page } from '@playwright/test'
import { expect } from './fixtures'

let counter = 0

/** A name no other test or run will use. */
export const uniqueName = (prefix: string) => `${prefix} ${Date.now().toString(36)}${(counter++).toString(36)}`

/** Calls the test backend through the frontend's proxy. */
export async function api<T = any>(
  request: APIRequestContext,
  method: 'get' | 'post' | 'put' | 'delete',
  path: string,
  data?: object,
): Promise<T> {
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
  const contact = await api(request, 'post', '/contacts', {
    name: uniqueName('Test Person'),
    organization_id: org.id,
    status: 'lead',
  })
  const deal = await api(request, 'post', '/deals', {
    name: uniqueName('Test deal'),
    organization_id: org.id,
    contact_id: contact.id,
    value,
    stage,
  })
  return { org, contact, deal }
}

export type LanguageName = 'English' | 'Español' | 'Français' | 'Deutsch' | 'Nederlands'

/** Picks a language in the user menu, which stays open, then closes it. */
export async function chooseLanguage(page: Page, name: LanguageName) {
  await page.locator('button.user-button').click()
  await page.getByRole('menuitemradio', { name, exact: true }).click()
  await page.keyboard.press('Escape')
}

/** What is cut off or overlapping on the page now, one line each. Empty when the layout holds. */
export function findLayoutProblems(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const problems: string[] = []
    const describe = (el: Element) =>
      `${el.tagName.toLowerCase()}.${el.className} "${(el.textContent ?? '').trim().slice(0, 40)}"`
    const shown = (el: Element) => {
      const box = el.getBoundingClientRect()
      const style = getComputedStyle(el)
      return box.width > 3 && box.height > 3 && style.visibility !== 'hidden' && style.display !== 'none'
    }
    const elements = [...document.querySelectorAll('body *')].filter((el) => !el.closest('svg') && shown(el))

    if (document.documentElement.scrollWidth > window.innerWidth + 1) problems.push('the page scrolls sideways')

    for (const el of elements) {
      const style = getComputedStyle(el)
      const scrolls = (box: Element | null) => !!box && ['auto', 'scroll'].includes(getComputedStyle(box).overflowX)
      if (style.display === 'inline' || scrolls(el) || scrolls(el.parentElement)) continue
      if (el.scrollWidth > el.clientWidth + 1) problems.push(`cut off: ${describe(el)}`)
      if (style.overflowY === 'hidden' && el.scrollHeight > el.clientHeight + 1)
        problems.push(`cut off: ${describe(el)}`)
    }

    const leaves = elements.filter(
      (el) => el.children.length === 0 && (el.textContent ?? '').trim() !== '' && !el.closest('.sr-only'),
    )
    for (const [i, a] of leaves.entries()) {
      for (const b of leaves.slice(i + 1)) {
        const x = a.getBoundingClientRect()
        const y = b.getBoundingClientRect()
        const across = Math.min(x.right, y.right) - Math.max(x.left, y.left)
        const down = Math.min(x.bottom, y.bottom) - Math.max(x.top, y.top)
        if (across > 2 && down > 2) problems.push(`overlap: ${describe(a)} and ${describe(b)}`)
      }
    }

    const chartText = [...document.querySelectorAll('svg text')].filter(shown)
    for (const [i, a] of chartText.entries()) {
      const box = a.getBoundingClientRect()
      const svg = a.closest('svg')!.getBoundingClientRect()
      if (box.left < svg.left - 1 || box.right > svg.right + 1) problems.push(`cut off: chart text ${describe(a)}`)
      for (const b of chartText.slice(i + 1)) {
        const other = b.getBoundingClientRect()
        const across = Math.min(box.right, other.right) - Math.max(box.left, other.left)
        const down = Math.min(box.bottom, other.bottom) - Math.max(box.top, other.top)
        if (across > 2 && down > 2) problems.push(`overlap: chart text ${describe(a)} and ${describe(b)}`)
      }
    }

    const rail = document.querySelector('.rail')?.getBoundingClientRect()
    for (const label of document.querySelectorAll('.rail-item small')) {
      const box = label.getBoundingClientRect()
      if (rail && (box.left < rail.left - 0.5 || box.right > rail.right + 0.5))
        problems.push(`cut off: rail label ${describe(label)}`)
    }
    return problems
  })
}
