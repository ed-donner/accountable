import { expect, test } from './fixtures.ts'
import { choose, confirmDeletion, detail, dialog, names, row, save, section } from './helpers.ts'

test('ajouter, rechercher, modifier et supprimer une organisation', async ({ page, allowStatus }) => {
  await page.goto('/organisations')
  await expect(names(page)).toHaveCount(6)

  // Une saisie refusée garde la fenêtre ouverte et la saisie en place.
  allowStatus(422)
  await page.getByRole('button', { name: 'Nouvelle organisation' }).click()
  await dialog(page).getByLabel('Site web').fill('pas une adresse')
  await dialog(page).getByRole('button', { name: 'Enregistrer' }).click()
  await expect(dialog(page).getByLabel('Nom')).toHaveAccessibleDescription('Saisissez un nom.')
  await expect(dialog(page).getByLabel('Site web')).toHaveAccessibleDescription('Saisissez une adresse web valide.')
  await expect(dialog(page).getByLabel('Site web')).toHaveValue('pas une adresse')

  await dialog(page).getByLabel('Nom').fill('Éditions Lumière')
  await dialog(page).getByLabel('Site web').fill('www.lumiere.example')
  await dialog(page).getByLabel("Secteur d'activité").fill('Édition')
  await save(page)
  await expect(page.getByText('Organisation ajoutée.')).toBeVisible()
  await page.reload()
  await expect(row(page, 'Éditions Lumière')).toContainText('lumiere.example')

  await page.getByRole('searchbox').fill('EDITIONS')
  await expect(names(page)).toHaveText(['Éditions Lumière'])
  await expect(page.getByText('1 résultat', { exact: true })).toBeVisible()

  await page.getByRole('button', { name: 'Modifier Éditions Lumière' }).click()
  await expect(dialog(page).getByLabel('Site web')).toHaveValue('https://www.lumiere.example')
  await dialog(page).getByLabel('Nom').fill('Éditions du Phare')
  await save(page)
  await page.reload()
  await expect(names(page)).toContainText(['Éditions du Phare'])

  await page.getByRole('link', { name: 'Éditions du Phare' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Éditions du Phare')
  await expect(detail(page, "Secteur d'activité")).toHaveText('Édition')
  await page.getByRole('button', { name: 'Supprimer', exact: true }).click()
  await confirmDeletion(page, 'Supprimer Éditions du Phare ?', "Aucun autre enregistrement n'est concerné.")
  await expect(page).toHaveURL(/\/organisations$/)
  await expect(names(page)).toHaveCount(6)
  await page.reload()
  await expect(names(page)).toHaveCount(6)
})

test('trier les colonnes', async ({ page }) => {
  await page.goto('/organisations')
  await expect(names(page).first()).toHaveText('Atelier Morvan')
  await page.getByRole('button', { name: 'Nom' }).click()
  await expect(names(page).first()).toHaveText('Novalys Logistique')
  await page.getByRole('button', { name: 'Affaires ouvertes' }).click()
  await expect(names(page).first()).toHaveText('Cabinet Ferrand')
  await page.getByRole('button', { name: 'Affaires ouvertes' }).click()
  await expect(names(page).first()).toHaveText('Novalys Logistique')
})

test('supprimer une organisation détache ses contacts et ses affaires', async ({ page }) => {
  await page.goto('/organisations/3')
  await expect(section(page, 'Contacts').getByRole('listitem')).toHaveCount(3)
  await expect(section(page, 'Affaires').getByRole('listitem')).toHaveCount(3)

  await page.goto('/organisations')
  await page.getByRole('button', { name: 'Supprimer Novalys Logistique' }).click()
  await confirmDeletion(
    page,
    'Supprimer Novalys Logistique ?',
    'Ses 3 contacts et 3 affaires seront conservés, sans organisation.',
  )
  await expect(row(page, 'Novalys Logistique')).toHaveCount(0)

  await page.goto('/contacts/6')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Karim Benali')
  await expect(detail(page, 'Organisation')).toHaveText('–')
  await page.goto('/affaires/7')
  await expect(detail(page, 'Organisation')).toHaveText('–')
  await expect(detail(page, 'Contact principal')).toHaveText('Karim Benali')
})

test('annuler une suppression ne supprime rien', async ({ page }) => {
  await page.goto('/organisations')
  await page.getByRole('button', { name: 'Supprimer Atelier Morvan' }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Annuler' }).click()
  await page.reload()
  await expect(row(page, 'Atelier Morvan')).toBeVisible()
})

test("ajouter un contact et une affaire depuis la page d'une organisation", async ({ page }) => {
  await page.goto('/organisations/2')
  await page.getByRole('button', { name: 'Nouveau contact' }).click()
  await dialog(page).getByLabel('Nom').fill('Julie Roche')
  await expect(dialog(page).getByRole('combobox', { name: 'Organisation' })).toHaveText('Atelier Morvan')
  await save(page)
  await expect(section(page, 'Contacts').getByRole('link', { name: 'Julie Roche' })).toBeVisible()

  await page.getByRole('button', { name: 'Nouvelle affaire' }).click()
  await dialog(page).getByLabel('Nom').fill('Escalier sur mesure')
  await choose(page, 'Contact principal', 'Julie Roche')
  await save(page)
  await section(page, 'Affaires').getByRole('link', { name: 'Escalier sur mesure' }).click()
  await expect(detail(page, 'Organisation')).toHaveText('Atelier Morvan')
  await expect(detail(page, 'Contact principal')).toHaveText('Julie Roche')
})
