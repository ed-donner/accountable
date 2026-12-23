import type { Page } from '@playwright/test'
import { expect, test } from './fixtures.ts'
import { choose, confirmDeletion, detail, dialog, french, inDays, names, row, save, timeline } from './helpers.ts'

const STAGES = [
  ['new', 'Nouvelle'],
  ['qualified', 'Qualifiée'],
  ['proposal', 'Proposition'],
  ['negotiation', 'Négociation'],
  ['won', 'Gagnée'],
  ['lost', 'Perdue'],
] as const

const edit = (page: Page) => page.getByRole('button', { name: 'Modifier', exact: true }).click()

test('ajouter, rechercher, trier, modifier et supprimer une affaire', async ({ page, allowStatus }) => {
  await page.goto('/affaires')
  await expect(names(page)).toHaveCount(14)

  allowStatus(422)
  await page.getByRole('button', { name: 'Nouvelle affaire' }).click()
  await dialog(page).getByLabel('Nom').fill('Écrans de bureau')
  await dialog(page).getByLabel('Valeur').fill('-5')
  await dialog(page).getByLabel('Probabilité').fill('120')
  await dialog(page).getByRole('button', { name: 'Enregistrer' }).click()
  await expect(dialog(page).getByLabel('Valeur')).toHaveAccessibleDescription('La valeur doit être positive ou nulle.')
  await expect(dialog(page).getByLabel('Probabilité')).toHaveAccessibleDescription(
    'La probabilité doit être comprise entre 0 et 100.',
  )
  await dialog(page).getByLabel('Valeur').fill('1 234,56')
  await dialog(page).getByLabel('Probabilité').fill('35')
  await choose(page, 'Contact principal', 'Nadia Chevalier')
  await expect(dialog(page).getByRole('combobox', { name: 'Organisation' })).toHaveText('Brasserie du Vieux Port')
  await dialog(page).getByLabel('Conclusion prévue').fill(inDays(30))
  await save(page)
  await page.reload()
  for (const text of ['Brasserie du Vieux Port', 'Nouvelle', '1 234,56 €', '35 %', french(inDays(30))]) {
    await expect(row(page, 'Écrans de bureau')).toContainText(text)
  }

  // La recherche porte aussi sur le contact et l'étape.
  await page.getByRole('searchbox').fill('nadia')
  await expect(names(page)).toHaveText(['Écrans de bureau'])
  await page.getByRole('searchbox').fill('negociation')
  await expect(names(page)).toHaveText(['Déploiement multi-sites'])
  await page.getByRole('searchbox').fill('')
  await page.getByRole('button', { name: 'Valeur' }).click()
  await expect(names(page).first()).toHaveText('Écrans de bureau')
  await page.getByRole('button', { name: 'Étape' }).click()
  await page.getByRole('button', { name: 'Étape' }).click()
  await expect(page.getByRole('row').nth(1)).toContainText('Perdue')

  await page.getByRole('button', { name: 'Modifier Écrans de bureau' }).click()
  await dialog(page).getByLabel('Valeur').fill('2000')
  await save(page)
  await page.reload()
  await expect(row(page, 'Écrans de bureau')).toContainText('2 000,00 €')

  await page.getByRole('button', { name: 'Supprimer Écrans de bureau' }).click()
  await confirmDeletion(page, 'Supprimer Écrans de bureau ?', "Aucun autre enregistrement n'est concerné.")
  await page.reload()
  await expect(names(page)).toHaveCount(14)
})

test('les six étapes sont les mêmes à l’écran et dans la base', async ({ page, request, baseURL }) => {
  await page.goto('/affaires')
  await page.getByRole('button', { name: 'Nouvelle affaire' }).click()
  for (const [stage, label] of STAGES) {
    await choose(page, 'Étape', label)
    const shown = await dialog(page).getByLabel('Probabilité').inputValue()
    // Sans probabilité envoyée, le backend applique la sienne.
    const created = await request.post(`${baseURL}/api/deals`, { data: { name: `Étape ${label}`, stage } })
    expect(String((await created.json()).probability)).toBe(shown)
  }
  await page.reload()
  for (const [, label] of STAGES) await expect(row(page, `Étape ${label}`)).toContainText(label)
})

test('faire passer une affaire par chaque étape depuis le formulaire', async ({ page }) => {
  await page.goto('/affaires/1')
  const probabilities = { Qualifiée: 20, Proposition: 40, Négociation: 60, Gagnée: 100, Perdue: 0, Nouvelle: 10 }
  let previous = 'Nouvelle'
  for (const [label, probability] of Object.entries(probabilities)) {
    await edit(page)
    await choose(page, 'Étape', label)
    await save(page)
    await expect(detail(page, 'Étape')).toHaveText(label)
    await expect(detail(page, 'Probabilité')).toHaveText(`${probability} %`)
    await expect(timeline(page).first()).toContainText(`Passée de ${previous} à ${label}`)
    previous = label
  }
})

test('gagner puis rouvrir une affaire', async ({ page }) => {
  await page.goto('/affaires/6')
  await edit(page)
  await choose(page, 'Étape', 'Gagnée')
  await expect(dialog(page).getByLabel('Conclue le')).toHaveValue(inDays(0))
  await dialog(page).getByLabel('Conclue le').fill(inDays(-3))
  await save(page)
  await page.reload()
  await expect(detail(page, 'Conclue le')).toHaveText(french(inDays(-3)))
  await expect(detail(page, 'Probabilité')).toHaveText('100 %')

  await edit(page)
  await choose(page, 'Étape', 'Négociation')
  await save(page)
  await expect(page.getByText('En retard')).toBeVisible()
  await expect(page.getByText(`Sa date de conclusion reste le ${french(inDays(-3))}.`)).toBeVisible()
  await page.getByRole('button', { name: 'Modifier la date' }).click()
  await dialog(page).getByLabel('Conclusion prévue').fill(inDays(20))
  await save(page)
  await expect(detail(page, 'Conclusion prévue')).toHaveText(french(inDays(20)))
  await expect(page.getByText('En retard')).toBeHidden()
})

test('une affaire conclue refuse une date future', async ({ page, allowStatus }) => {
  allowStatus(422)
  await page.goto('/affaires/8')
  await edit(page)
  await dialog(page).getByLabel('Conclue le').fill(inDays(1))
  await dialog(page).getByRole('button', { name: 'Enregistrer' }).click()
  await expect(dialog(page).getByLabel('Conclue le')).toHaveAccessibleDescription(
    "Indiquez une date de conclusion, au plus tard aujourd'hui.",
  )
})

test('le retard est visible dans le tableau et sur la page', async ({ page }) => {
  await page.goto('/affaires')
  await expect(page.getByRole('row').filter({ hasText: 'En retard' })).toHaveCount(2)
  await expect(row(page, 'Gestion des stocks')).toContainText('En retard')
  await page.getByRole('link', { name: 'Formation des équipes' }).click()
  await expect(page.getByText('En retard', { exact: true }).first()).toBeVisible()
})

test('supprimer une affaire supprime ses activités', async ({ page }) => {
  await page.goto('/affaires/8')
  await expect(timeline(page)).toHaveCount(2)
  await page.getByRole('button', { name: 'Supprimer', exact: true }).click()
  await confirmDeletion(page, 'Supprimer Caisse et fidélité ?', 'Ses 2 activités seront supprimées.')
  await expect(page).toHaveURL(/\/affaires$/)
  await page.goto('/contacts/1')
  await expect(page.getByText('Accord oral de Solène Aubry')).toHaveCount(0)
  await expect(page.getByText("Faire le point après l'installation")).toBeVisible()
})
