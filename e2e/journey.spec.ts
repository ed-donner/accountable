import type { Page } from '@playwright/test'
import { test, expect } from './fixtures'
import { apiGet, chooseOption, row, save, search, uniq } from './helpers'

interface Dashboard {
  today: string
  kpis: { won_this_month: number; open_count: number }
}

const toNumber = (s: string | null) => Number((s ?? '').replace(/[^0-9.]/g, ''))
const nav = (page: Page, label: string) =>
  page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: label }).click()
const timeline = (page: Page) => page.getByRole('list', { name: 'Timeline' })

function nextDay(iso: string): string {
  const d = new Date(`${iso}T12:00:00`)
  d.setDate(d.getDate() + 1)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

test('a salesperson works one deal from first contact to won (success criteria 1–6)', async ({ page }) => {
  test.setTimeout(90_000)
  const org = uniq('Journey Ltd')
  const person = uniq('Journey Person')
  const dealName = uniq('Journey Deal')
  const call = uniq('Called about the pilot')

  // 1. Land on the dashboard.
  await page.goto('/')
  await expect(page.getByTestId('kpi-won-month')).toBeVisible()
  const wonBefore = toNumber(await page.getByTestId('kpi-won-month').textContent())
  const { today } = await apiGet<Dashboard>(page, '/dashboard')

  // 2. Add an organization, a lead contact at it, and a deal with that contact.
  await nav(page, 'Orgs')
  await page.getByRole('button', { name: 'Add organization' }).click()
  await page.getByLabel('Name').fill(org)
  await page.getByLabel('Industry').fill('Logistics')
  await save(page)

  await nav(page, 'Contacts')
  await page.getByRole('button', { name: 'Add contact' }).click()
  await page.getByLabel('Name').fill(person)
  await page.getByLabel('Email').fill('journey@example.com')
  await chooseOption(page, 'Organization', org)
  await save(page)
  await search(page, 'Search contacts', person)
  await expect(row(page, person)).toContainText('Lead')

  await nav(page, 'Deals')
  await page.getByRole('button', { name: 'Add deal' }).click()
  await page.getByLabel('Name').fill(dealName)
  await page.getByLabel('Value (USD)').fill('23456')
  await chooseOption(page, 'Main contact', person)
  await save(page)

  // 3. Log a call with a follow-up on the contact.
  await nav(page, 'Contacts')
  await search(page, 'Search contacts', person)
  await row(page, person).getByText(person, { exact: true }).click()
  await page.getByRole('button', { name: 'Log activity' }).first().click()
  const dialog = page.getByRole('dialog')
  await dialog.getByText('Call', { exact: true }).click()
  await dialog.getByLabel(/What happened/).fill(call)
  await dialog.getByLabel('Follow-up date').fill(nextDay(today))
  await dialog.getByRole('button', { name: 'Log activity' }).click()
  await expect(dialog).toBeHidden()
  await expect(timeline(page)).toContainText(call)

  // 4. Move the deal across the board from New to Won with the keyboard.
  await nav(page, 'Pipeline')
  const card = page.locator('.deal-card', { hasText: dealName })
  await expect(page.getByRole('region', { name: 'New column' })).toContainText(dealName)
  await card.focus()
  await page.keyboard.press('Space')
  await expect(card.first()).toHaveAttribute('aria-pressed', 'true')
  for (const stage of ['Qualified', 'Proposal', 'Negotiation', 'Won']) {
    await page.keyboard.press('ArrowRight')
    await expect(page.getByRole('region', { name: `${stage} column` })).toContainText(dealName)
  }
  await page.keyboard.press('Space')
  await expect(card.first()).not.toHaveAttribute('aria-pressed', 'true')
  await expect
    .poll(
      async () =>
        (await apiGet<{ name: string; stage: string }[]>(page, '/deals')).find((d) => d.name === dealName)?.stage,
    )
    .toBe('won')

  // 5. The contact is now a customer, the timelines show each step, the dashboard has changed.
  const check = async () => {
    await nav(page, 'Contacts')
    await search(page, 'Search contacts', person)
    await expect(row(page, person)).toContainText('Customer')
    await row(page, person).getByText(person, { exact: true }).click()
    await expect(timeline(page)).toContainText(call)
    await expect(timeline(page)).toContainText('Moved from New to Won')
    await expect(timeline(page)).toContainText('Status changed from Lead to Customer')

    await page.getByRole('link', { name: dealName }).first().click()
    await expect(page.getByRole('heading', { level: 1 })).toContainText(dealName)
    await expect(timeline(page)).toContainText('Moved from New to Won')

    await page.getByRole('link', { name: org }).first().click()
    await expect(page.getByRole('heading', { level: 1 })).toContainText(org)
    await expect(timeline(page)).toContainText(call)
    await expect(timeline(page)).toContainText('Moved from New to Won')

    await nav(page, 'Home')
    await expect
      .poll(async () => toNumber(await page.getByTestId('kpi-won-month').textContent()))
      .toBe(wonBefore + 23456)
    await expect(page.getByRole('group', { name: 'Coming up' })).toContainText(call)
  }
  await check()

  // 6. Reload: everything is still there.
  await page.reload()
  await check()
})
