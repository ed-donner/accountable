import { expect, type Page } from '@playwright/test'

let n = 0
/** A name no sample record has, so specs don't trip over each other's data. */
export function uniq(prefix: string): string {
  n += 1
  return `${prefix} ${Date.now().toString(36)}${n}`
}

/** Pick from a searchable select. With no option given, picks the first real choice. */
export async function chooseOption(page: Page, combobox: string, option?: string) {
  await page.getByRole('combobox', { name: combobox }).click()
  if (option) await page.getByPlaceholder('Type to search').fill(option)
  const list = page.getByRole('listbox')
  const choice = option ? list.getByRole('option', { name: option }) : list.getByRole('option', { name: /^(?!No )/ })
  await choice.first().click()
  await expect(page.getByPlaceholder('Type to search')).toBeHidden()
}

export async function search(page: Page, label: string, text: string) {
  await page.getByRole('searchbox', { name: label }).fill(text)
}

export function row(page: Page, text: string) {
  return page.getByRole('row').filter({ hasText: text })
}

export async function save(page: Page) {
  await page.getByRole('dialog').getByRole('button', { name: 'Save' }).click()
  await expect(page.getByRole('dialog')).toBeHidden()
}

export async function apiGet<T>(page: Page, path: string): Promise<T> {
  const res = await page.request.get(`/api${path}`)
  expect(res.ok()).toBeTruthy()
  return (await res.json()) as T
}
