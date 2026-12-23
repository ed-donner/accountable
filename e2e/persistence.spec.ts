import { expect, test } from './fixtures.ts'
import { dialog, names, row, save } from './helpers.ts'

test('les modifications survivent à un redémarrage, puis la réinitialisation les efface', async ({ page, server }) => {
  await page.goto('/organisations')
  await page.getByRole('button', { name: 'Nouvelle organisation' }).click()
  await dialog(page).getByLabel('Nom').fill('Ajoutée')
  await save(page)
  await page.getByRole('button', { name: 'Supprimer Atelier Morvan' }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Supprimer' }).click()
  await expect(names(page)).toHaveCount(6)

  await server.restartBackend()
  await page.reload()
  await expect(row(page, 'Ajoutée')).toBeVisible()
  await expect(row(page, 'Atelier Morvan')).toHaveCount(0)

  await server.seed()
  await page.reload()
  await expect(row(page, 'Atelier Morvan')).toBeVisible()
  await expect(row(page, 'Ajoutée')).toHaveCount(0)
})

test('un serveur arrêté est signalé et rien ne paraît enregistré', async ({ page, server, allowStatus }) => {
  allowStatus(500, 502, 504)
  await page.goto('/organisations')
  await expect(names(page)).toHaveCount(6)
  await server.stopBackend()
  try {
    await page.getByRole('button', { name: 'Nouvelle organisation' }).click()
    await dialog(page).getByLabel('Nom').fill('Perdue')
    await dialog(page).getByRole('button', { name: 'Enregistrer' }).click()
    await expect(dialog(page).getByRole('alert')).toContainText('Accountable ne répond pas.')
    await page.reload()
    await expect(page.getByRole('alert')).toContainText('Les données ne sont pas disponibles')
  } finally {
    await server.startBackend()
  }
  await page.getByRole('button', { name: 'Réessayer' }).click()
  await expect(names(page)).toHaveCount(6)
  await expect(row(page, 'Perdue')).toHaveCount(0)
})
