import type { Locator, Page } from '@playwright/test'
import { expect } from './fixtures'

export async function navigate(page: Page, section: string) {
  const navigation = page.getByRole('navigation', { name: 'Main' })
  await navigation.getByRole('link', { name: section, exact: true }).click()
  await expect(page.getByRole('heading', { name: section, exact: true, level: 1 })).toBeVisible()
}

export async function openRecord(page: Page, section: string, name: string) {
  await navigate(page, section)
  await page.getByRole('link', { name, exact: true }).click()
  await expect(page.getByRole('heading', { name, exact: true, level: 1 })).toBeVisible()
}

export async function openForm(page: Page, trigger: Locator, title: string) {
  await trigger.click()
  const dialog = page.getByRole('dialog', { name: title, exact: true })
  await expect(dialog).toBeVisible()
  return dialog
}

export async function save(dialog: Locator) {
  await dialog.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(dialog).toHaveCount(0)
}

export function dateAt(offset: number) {
  const date = new Date()
  date.setDate(date.getDate() + offset)
  return date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0') + '-' + String(date.getDate()).padStart(2, '0')
}

export function column(page: Page, stage: string) {
  return page.getByRole('region', { name: stage, exact: true })
}

export function cardOrder(page: Page, stage: string) {
  return column(page, stage).getByRole('listitem').getByRole('link')
}

export async function keyboardMove(page: Page, name: string, keys: string[]) {
  const handle = page.getByRole('button', { name: `Move ${name}`, exact: true })
  await handle.focus()
  await page.keyboard.press('Space')
  for (const key of keys) await page.keyboard.press(key)
  await page.keyboard.press('Space')
}

export async function dragCard(page: Page, name: string, target: Locator, { x: targetX = 0.5, y: targetY = 0.5 } = {}) {
  const handle = page.getByRole('button', { name: `Move ${name}`, exact: true })
  await target.scrollIntoViewIfNeeded()
  const start = await handle.boundingBox()
  const end = await target.boundingBox()
  if (!start || !end) throw new Error('Drag handle or destination is outside the board')
  const x = start.x + start.width / 2
  const y = start.y + start.height / 2
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x, y + 7)
  await page.mouse.move(end.x + end.width * targetX, end.y + end.height * targetY, { steps: 16 })
  await page.mouse.up()
}

export function addDaysTime(offset: number) {
  return dateAt(offset) + 'T10:30'
}

export async function logActivity(page: Page, fields: {
  description: string; type?: string; happened?: string; due?: string
}) {
  const form = await openForm(page, page.getByRole('button', { name: 'Log activity', exact: true }), 'Log activity')
  await form.getByLabel('Description').fill(fields.description)
  if (fields.type) await form.getByLabel('Type', { exact: true }).selectOption(fields.type)
  if (fields.happened) await form.getByLabel('When it happened').fill(fields.happened)
  if (fields.due) await form.getByLabel('Follow-up date').fill(fields.due)
  await save(form)
}

export function activityRow(page: Page, description: string) {
  return page.getByRole('region', { name: 'Activity timeline' }).getByRole('listitem').filter({ hasText: description })
}

export function followUpRow(page: Page, group: string, description: string) {
  return page.getByRole('region', { name: group, exact: true }).getByRole('listitem').filter({ hasText: description })
}
