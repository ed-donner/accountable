import { expect, test } from './fixtures.ts'

const SECTIONS = [
  ['Organisations', 'Maison Solène'],
  ['Contacts', 'Solène Aubry'],
  ['Affaires', 'Gestion des stocks'],
  ['Pipeline', 'Gestion des stocks'],
] as const

test("arrivée sur le tableau de bord, puis données d'exemple dans chaque section", async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Tableau de bord')
  await expect(page).toHaveTitle('Tableau de bord · Accountable')
  const nav = page.getByRole('navigation', { name: 'Sections' })
  await expect(nav.getByRole('link', { name: 'Tableau de bord' })).toHaveAttribute('aria-current', 'page')
  for (const [name, example] of SECTIONS) {
    await nav.getByRole('link', { name }).click()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(name)
    await expect(page.getByRole('link', { name: example })).toBeVisible()
    await expect(nav.locator('[aria-current]')).toHaveText(name)
  }
  for (const name of ['Affaires', 'Contacts', 'Organisations', 'Tableau de bord']) {
    await page.goBack()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(name)
  }
})

test('adresse inconnue', async ({ page }) => {
  await page.goto('/nimporte-quoi')
  await expect(page.getByRole('heading', { name: 'Introuvable' })).toBeVisible()
  await page.getByRole('link', { name: 'Revenir au tableau de bord' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Tableau de bord')
})

test('enregistrement inconnu', async ({ page, allowStatus }) => {
  allowStatus(404)
  for (const path of ['/organisations/999', '/contacts/abc', '/affaires/0']) {
    await page.goto(path)
    await expect(page.getByRole('heading', { name: 'Introuvable' })).toBeVisible()
  }
})
