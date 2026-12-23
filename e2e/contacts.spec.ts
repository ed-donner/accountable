import { expect, test } from './fixtures.ts'
import { choose, confirmDeletion, detail, dialog, names, row, save, section } from './helpers.ts'

test('ajouter, rechercher, modifier et supprimer un contact', async ({ page, allowStatus }) => {
  await page.goto('/contacts')
  await expect(names(page)).toHaveCount(15)

  allowStatus(422)
  await page.getByRole('button', { name: 'Nouveau contact' }).click()
  await dialog(page).getByLabel('Nom').fill('Zoé Laurent')
  await dialog(page).getByLabel('E-mail').fill('zoe.laurent')
  await choose(page, 'Statut', 'Qualifié')
  await choose(page, 'Organisation', 'Cabinet Ferrand')
  await dialog(page).getByRole('button', { name: 'Enregistrer' }).click()
  await expect(dialog(page).getByLabel('E-mail')).toHaveAccessibleDescription(
    'Saisissez un e-mail valide, par exemple nom@entreprise.fr.',
  )
  await dialog(page).getByLabel('E-mail').fill('zoe.laurent@cabinet-ferrand.example')
  await save(page)
  await page.reload()
  await expect(row(page, 'Zoé Laurent')).toContainText('Cabinet Ferrand')
  await expect(row(page, 'Zoé Laurent')).toContainText('Qualifié')

  await page.getByRole('searchbox').fill('zoe')
  await expect(names(page)).toHaveText(['Zoé Laurent'])
  await page.getByRole('button', { name: 'Modifier Zoé Laurent' }).click()
  await dialog(page).getByLabel('Téléphone').fill('01 99 00 47 09')
  await choose(page, 'Statut', 'Client')
  await choose(page, 'Organisation', 'Aucune')
  await save(page)
  await page.reload()
  await expect(row(page, 'Zoé Laurent')).toContainText('Client')
  await expect(row(page, 'Zoé Laurent')).toContainText('01 99 00 47 09')
  await expect(row(page, 'Zoé Laurent')).not.toContainText('Cabinet Ferrand')

  await page.getByRole('button', { name: 'Supprimer Zoé Laurent' }).click()
  await confirmDeletion(page, 'Supprimer Zoé Laurent ?', "Aucun autre enregistrement n'est concerné.")
  await page.reload()
  await expect(names(page)).toHaveCount(15)
})

test('filtrer par statut, avec la recherche', async ({ page }) => {
  await page.goto('/contacts')
  const filter = page.getByRole('group', { name: 'Filtrer par statut' })
  await filter.getByRole('button', { name: 'Prospects' }).click()
  await expect(names(page)).toHaveCount(5)
  await filter.getByRole('button', { name: 'Clients' }).click()
  await expect(names(page)).toHaveCount(6)
  await page.getByRole('searchbox').fill('solene')
  await expect(names(page)).toHaveText(['Hugo Lemaire', 'Solène Aubry'])
  await filter.getByRole('button', { name: 'Qualifiés' }).click()
  await expect(page.getByText('Aucun résultat')).toBeVisible()
})

test('trier par statut suit leur ordre métier', async ({ page }) => {
  await page.goto('/contacts')
  await page.getByRole('button', { name: 'Statut' }).click()
  await expect(page.getByRole('row').nth(1)).toContainText('Prospect')
  await page.getByRole('button', { name: 'Statut' }).click()
  await expect(page.getByRole('row').nth(1)).toContainText('Client')
})

test("la page d'un contact mène à son organisation et à ses affaires", async ({ page }) => {
  await page.goto('/contacts')
  await page.getByRole('link', { name: 'Solène Aubry' }).click()
  await detail(page, 'Organisation').getByRole('link').click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Maison Solène')
  await page.goBack()
  await section(page, 'Affaires').getByRole('link', { name: 'Caisse et fidélité' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Caisse et fidélité')
})

test('supprimer un contact conserve ses affaires', async ({ page }) => {
  await page.goto('/contacts/1')
  await page.getByRole('button', { name: 'Supprimer', exact: true }).click()
  await confirmDeletion(
    page,
    'Supprimer Solène Aubry ?',
    'Ses 2 affaires seront conservées, sans contact principal. Son activité sera supprimée.',
  )
  await expect(page).toHaveURL(/\/contacts$/)
  await page.goto('/affaires/8')
  await expect(detail(page, 'Contact principal')).toHaveText('–')
  await expect(page.getByText('Accord oral de Solène Aubry')).toBeVisible()
})

test('modifier un contact garde ce qui a changé dans un autre onglet', async ({ page, request, baseURL }) => {
  await page.goto('/contacts/1')
  await page.getByRole('button', { name: 'Modifier', exact: true }).click()
  await dialog(page).getByLabel('Intitulé de poste').fill('Présidente')

  await request.patch(`${baseURL}/api/contacts/1`, { data: { phone: '01 99 00 99 99' } })
  // Revenir dans l'onglet recharge la page derrière la fenêtre.
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange', { bubbles: true })))
  await expect(page.locator('.details')).toContainText('01 99 00 99 99')

  await save(page)
  await page.reload()
  await expect(detail(page, 'Intitulé de poste')).toHaveText('Présidente')
  await expect(detail(page, 'Téléphone')).toHaveText('01 99 00 99 99')
})
