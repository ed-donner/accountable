import type { Page } from '@playwright/test'
import { expect, test } from './fixtures.ts'
import { choose, dialog, french, inDays, save } from './helpers.ts'

const figure = (page: Page, label: string) =>
  page.locator('.key-figures > div').filter({ has: page.getByText(label, { exact: true }) }).locator('dd')
const currentMonth = (page: Page, chart: string) => page.getByRole('table', { name: chart }).getByRole('row').last()
const funnel = (page: Page) => page.locator('.funnel li')
const followUps = (page: Page) => page.getByRole('list', { name: 'Relances' }).getByRole('listitem')
const recent = (page: Page) => page.getByRole('list', { name: 'Activité récente' }).getByRole('listitem')

test('les chiffres, les graphiques et l’entonnoir suivent une vente', async ({ page }) => {
  await page.goto('/')
  await expect(figure(page, 'Gagné ce mois-ci')).toHaveText('46 600 €')
  await expect(figure(page, 'Affaires gagnées ce mois-ci')).toHaveText('2')
  await expect(figure(page, 'Pipeline ouvert')).toHaveText('154 100 €')
  await expect(figure(page, "Chiffre d'affaires attendu")).toHaveText('56 550 €')
  await expect(currentMonth(page, "Chiffre d'affaires gagné par mois")).toContainText('46 600 €')
  await expect(currentMonth(page, 'Affaires gagnées par mois')).toContainText('2 affaires gagnées')
  await expect(funnel(page).last()).toContainText('94 100 €')

  await page.goto('/affaires/7')
  await page.getByRole('button', { name: 'Modifier', exact: true }).click()
  await choose(page, 'Étape', 'Gagnée')
  await save(page)
  await page.getByRole('link', { name: 'Tableau de bord' }).click()

  await expect(figure(page, 'Gagné ce mois-ci')).toHaveText('92 600 €')
  await expect(figure(page, 'Affaires gagnées ce mois-ci')).toHaveText('3')
  await expect(figure(page, 'Pipeline ouvert')).toHaveText('108 100 €')
  await expect(figure(page, "Chiffre d'affaires attendu")).toHaveText('28 950 €')
  await expect(currentMonth(page, "Chiffre d'affaires gagné par mois")).toContainText('92 600 €')
  await expect(currentMonth(page, 'Affaires gagnées par mois')).toContainText('3 affaires gagnées')
  await expect(page.locator('.revenue .recharts-label-list')).toContainText('92 600 €')
  await expect(page.locator('.won-deals .recharts-label-list')).toContainText('3')
  await expect(funnel(page).last()).toContainText('140 100 €')
  await expect(recent(page).first()).toContainText('Passée de Négociation à Gagnée')
  await expect(recent(page).first()).toContainText('Déploiement multi-sites')
  await page.reload()
  await expect(figure(page, 'Gagné ce mois-ci')).toHaveText('92 600 €')
})

test('les barres de l’entonnoir sont proportionnelles aux valeurs', async ({ page }) => {
  await page.goto('/')
  await expect(funnel(page)).toHaveCount(5)
  await expect(funnel(page)).toContainText(['277 600 €', '254 700 €', '210 500 €', '140 100 €', '94 100 €'])
  const widths = await page.locator('.funnel-bar').evaluateAll((bars) => bars.map((bar) => bar.getBoundingClientRect().width))
  const shares = [277_600, 254_700, 210_500, 140_100, 94_100].map((value) => value / 277_600)
  shares.forEach((share, index) => expect(widths[index]! / widths[0]!).toBeCloseTo(share, 2))
})

test('les graphiques montrent chaque mois, zéros compris, et le détail au survol', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('.revenue .recharts-line-dot')).toHaveCount(6)
  await expect(page.locator('.won-deals .recharts-label-list text')).toHaveText(['1', '0', '1', '1', '0', '2'])
  await page.locator('.revenue .recharts-line-dot').last().hover()
  await expect(page.locator('.revenue .chart-tooltip')).toContainText('46 600 €')
  await page.locator('.won-deals .recharts-bar-rectangle').last().hover()
  await expect(page.locator('.won-deals .chart-tooltip')).toContainText('2 affaires gagnées')
})

test('relances en retard et à venir, puis marquées comme faites', async ({ page }) => {
  await page.goto('/')
  await expect(followUps(page)).toHaveCount(7)
  await expect(page.getByRole('heading', { name: 'Relances, dont 2 en retard' })).toBeVisible()
  await expect(followUps(page).first()).toContainText('Demander une réponse sur le devis')
  await expect(followUps(page).filter({ hasText: 'En retard' })).toHaveCount(2)

  await followUps(page).first().getByRole('checkbox').click()
  await expect(followUps(page)).toHaveCount(6)
  await expect(page.getByRole('heading', { name: 'Relances, dont 1 en retard' })).toBeVisible()
  await page.reload()
  await expect(followUps(page)).toHaveCount(6)
  await expect(followUps(page)).not.toContainText(['Demander une réponse sur le devis'])
})

test('une nouvelle relance apparaît, et « Tout afficher » montre les suivantes', async ({ page }) => {
  await page.goto('/contacts/15')
  for (const [description, day] of [['Rappeler Antoine', -1], ['Dernière relance', 90]] as const) {
    await page.getByRole('button', { name: 'Nouvelle activité' }).click()
    await dialog(page).getByLabel('Description').fill(description)
    await dialog(page).getByLabel('Date de relance (facultative)').fill(inDays(day))
    await save(page)
  }
  await page.getByRole('link', { name: 'Tableau de bord' }).click()
  await expect(followUps(page)).toHaveCount(8)
  const added = followUps(page).filter({ hasText: 'Rappeler Antoine' })
  await expect(added).toContainText('En retard')
  await expect(added).toContainText(french(inDays(-1)))
  await expect(page.getByText('Dernière relance')).toHaveCount(1) // seulement dans l'activité récente
  await page.getByRole('button', { name: 'Tout afficher (9)' }).click()
  await expect(followUps(page)).toHaveCount(9)
  await expect(followUps(page).last()).toContainText('Dernière relance')

  await expect(recent(page)).toHaveCount(10)
  await added.getByRole('link', { name: 'Antoine Roussel' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Antoine Roussel')
})

test('ajouter une affaire depuis le tableau de bord', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Nouvelle affaire' }).click()
  await dialog(page).getByLabel('Nom').fill('Affaire du jour')
  await dialog(page).getByLabel('Valeur').fill('10 000')
  await save(page)
  await expect(figure(page, 'Pipeline ouvert')).toHaveText('164 100 €')
  await expect(figure(page, "Chiffre d'affaires attendu")).toHaveText('57 550 €')
})
