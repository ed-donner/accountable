import { expect, test } from './fixtures.ts'
import { choose, confirmDeletion, dialog, french, inDays, save, timeline } from './helpers.ts'

for (const [kind, path] of [['un contact', '/contacts/15'], ['une affaire', '/affaires/1']] as const) {
  test(`note, appel et e-mail sur ${kind}, du plus récent au plus ancien`, async ({ page }) => {
    await page.goto(path)
    await expect(timeline(page)).toHaveCount(1)
    for (const [type, description, day] of [
      ['Appel', 'Appel du matin', inDays(-1)],
      ['E-mail', 'Devis envoyé', inDays(-3)],
      ['Note', 'Budget confirmé', inDays(-2)],
    ] as const) {
      await page.getByRole('button', { name: 'Nouvelle activité' }).click()
      await choose(page, 'Type', type)
      await dialog(page).getByLabel('Date et heure').fill(`${day}T09:15`)
      await dialog(page).getByLabel('Description').fill(description)
      await save(page)
    }
    await page.reload()
    await expect(timeline(page)).toHaveCount(4)
    for (const [index, type, text] of [[0, 'Appel', 'Appel du matin'], [1, 'Note', 'Budget confirmé'], [2, 'E-mail', 'Devis envoyé']] as const) {
      await expect(timeline(page).nth(index)).toContainText(text)
      await expect(timeline(page).nth(index).getByRole('img', { name: type })).toBeVisible()
    }
    await expect(timeline(page).first()).toContainText(`${french(inDays(-1))}09:15`)
  })
}

test('la date est maintenant par défaut et la description est obligatoire', async ({ page, allowStatus }) => {
  allowStatus(422)
  await page.goto('/contacts/1')
  await page.getByRole('button', { name: 'Nouvelle activité' }).click()
  await expect(dialog(page).getByLabel('Date et heure')).toHaveValue(new RegExp(`^${inDays(0)}T`))
  await dialog(page).getByLabel('Date et heure').fill('')
  await dialog(page).getByRole('button', { name: 'Enregistrer' }).click()
  await expect(dialog(page).getByLabel('Description')).toHaveAccessibleDescription('Saisissez une description.')
  await expect(dialog(page).getByLabel('Date et heure')).toHaveAccessibleDescription("Indiquez la date et l'heure.")
})

test('modifier et supprimer une activité', async ({ page }) => {
  await page.goto('/affaires/1')
  await page.getByRole('button', { name: /^Modifier l'activité/ }).click()
  await dialog(page).getByLabel('Description').fill('Texte corrigé')
  await save(page)
  await page.reload()
  await expect(timeline(page)).toContainText(['Texte corrigé'])
  await page.getByRole('button', { name: /^Supprimer l'activité/ }).click()
  await confirmDeletion(page, 'Supprimer cette activité ?', 'Cette activité sera supprimée.')
  await expect(page.getByText('Aucune activité.')).toBeVisible()
  await page.reload()
  await expect(page.getByText('Aucune activité.')).toBeVisible()
})

test("un changement d'étape s'ajoute à la chronologie et ne se modifie pas", async ({ page }) => {
  await page.goto('/affaires/1')
  await page.getByRole('button', { name: 'Modifier', exact: true }).click()
  await choose(page, 'Étape', 'Négociation')
  await save(page)
  const entry = timeline(page).first()
  await expect(entry).toContainText('Passée de Nouvelle à Négociation')
  await expect(entry.getByRole('button')).toHaveCount(0)
  // Elle figure aussi sur la page du contact, avec le nom de l'affaire.
  await page.goto('/contacts/1')
  await expect(timeline(page).first()).toContainText('Passée de Nouvelle à Négociation')
  await timeline(page).first().getByRole('link', { name: 'Refonte du site de vente' }).click()
  await expect(page).toHaveURL(/\/affaires\/1$/)
})

test('relance faite puis annulée', async ({ page }) => {
  await page.goto('/affaires/5')
  const entry = timeline(page).filter({ hasText: 'Demander une réponse sur le devis' })
  await expect(entry).toContainText('En retard')
  await entry.getByRole('checkbox').click()
  await expect(entry).toContainText('Relance faite')
  await expect(entry).not.toContainText('En retard')
  await page.reload()
  await expect(entry.getByRole('checkbox')).toBeChecked()
  await entry.getByRole('checkbox').click()
  await expect(entry).toContainText('En retard')
  await expect(entry.getByRole('checkbox')).not.toBeChecked()
})

test('retirer la date de relance', async ({ page }) => {
  await page.goto('/affaires/5')
  const entry = timeline(page).filter({ hasText: 'Demander une réponse sur le devis' })
  await entry.getByRole('checkbox').click()
  await expect(entry).toContainText('Relance faite')
  await entry.getByRole('button', { name: /^Modifier/ }).click()
  await expect(dialog(page).getByLabel('Relance faite')).toBeChecked()
  await dialog(page).getByLabel('Date de relance (facultative)').fill('')
  await expect(dialog(page).getByLabel('Relance faite')).toBeHidden()
  await save(page)
  await expect(entry.getByRole('checkbox')).toHaveCount(0)
})
