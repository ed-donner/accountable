import { type Locator, type Page, expect } from '@playwright/test'

const pad = (value: number) => String(value).padStart(2, '0')

/** Une date par rapport à aujourd'hui, « 2026-12-23 ». */
export function inDays(days: number): string {
  const date = new Date()
  date.setDate(date.getDate() + days)
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/** « 2026-12-23 » → « 23/12/2026 » */
export const french = (iso: string) => iso.split('-').reverse().join('/')

/** La ligne d'un tableau dont le nom est exactement `name`. */
export const row = (page: Page, name: string) =>
  page.getByRole('row').filter({ has: page.getByRole('link', { name, exact: true }) })

/** Les noms affichés dans le tableau, dans l'ordre. */
export const names = (page: Page) => page.locator('.data-table tbody td:first-child')

export const dialog = (page: Page) => page.getByRole('dialog')

export async function choose(page: Page, label: string, option: string) {
  await dialog(page).getByRole('combobox', { name: label }).click()
  await page.getByRole('option', { name: option, exact: true }).click()
}

export async function save(page: Page) {
  await dialog(page).getByRole('button', { name: 'Enregistrer' }).click()
  await expect(dialog(page)).toBeHidden()
}

/** Supprime après avoir vérifié la conséquence annoncée. */
export async function confirmDeletion(page: Page, title: string, consequence: string) {
  const confirmation = page.getByRole('alertdialog', { name: title })
  await expect(confirmation).toContainText(consequence)
  await confirmation.getByRole('button', { name: 'Supprimer' }).click()
  await expect(confirmation).toBeHidden()
}

/** La valeur d'un champ sur la page d'un enregistrement. */
export const detail = (page: Page, label: string): Locator =>
  page.locator('.details > div').filter({ has: page.getByText(label, { exact: true }) }).locator('dd')

export const timeline = (page: Page) => page.getByRole('list', { name: 'Chronologie' }).getByRole('listitem')

export const section = (page: Page, title: string) =>
  page.locator('section').filter({ has: page.getByRole('heading', { name: title, exact: true }) })
