import type { Locator, Page } from '@playwright/test'
import { expect, test } from './fixtures.ts'
import { choose, dialog, french, inDays, row, save, timeline } from './helpers.ts'

test.beforeEach(async ({ page }) => {
  await page.goto('/pipeline')
  await expect(page.getByRole('article')).toHaveCount(14)
})

const column = (page: Page, stage: string) => page.getByRole('region', { name: stage, exact: true })
const cards = (page: Page, stage: string) => column(page, stage).getByRole('article')
const card = (page: Page, name: string) => page.getByRole('article', { name, exact: true })
const expectCards = (page: Page, stage: string, names: string[]) =>
  expect
    .poll(() => cards(page, stage).evaluateAll((all) => all.map((element) => element.getAttribute('aria-label'))))
    .toEqual(names)
const expectTotals = async (page: Page, stage: string, ...figures: string[]) => {
  for (const figure of figures) await expect(column(page, stage).locator('header')).toContainText(figure)
}
const boardTotals = (page: Page) => page.locator('.board-totals')
const moved = (page: Page) => page.waitForResponse((response) => response.url().endsWith('/move'))

async function centre(target: Locator) {
  await target.scrollIntoViewIfNeeded()
  const box = (await target.boundingBox())!
  return { x: box.x + box.width / 2, y: box.y + box.height / 2, height: box.height }
}

/** Prend une carte et l'amène, par étapes, à `offset` pixels sous le centre de la cible. */
async function drag(page: Page, name: string, target: Locator, offset = 0) {
  const from = await centre(card(page, name))
  await page.mouse.move(from.x, from.y)
  await page.mouse.down()
  await page.mouse.move(from.x + 10, from.y + 10, { steps: 3 })
  const to = await centre(target)
  await page.mouse.move(to.x, to.y + offset, { steps: 12 })
  // L'aperçu fait bouger les cartes : un dernier mouvement confirme la cible.
  await page.mouse.move(to.x + 1, to.y + offset, { steps: 2 })
}
async function dragAndDrop(page: Page, name: string, target: Locator, offset = 0) {
  await drag(page, name, target, offset)
  const response = moved(page)
  await page.mouse.up()
  expect((await response).status()).toBe(200)
}

test('vers une autre colonne : étape, probabilité, date et totaux', async ({ page }) => {
  await expect(boardTotals(page)).toContainText('154 100 €')
  await expect(boardTotals(page)).toContainText('56 550 €')
  await dragAndDrop(page, 'Déploiement multi-sites', card(page, 'Caisse et fidélité'), -30)
  await expect(cards(page, 'Négociation')).toHaveCount(0)
  await expectTotals(page, 'Négociation', '0 €')
  await expectTotals(page, 'Gagnée', '6', '140 100 €')
  await expect(boardTotals(page)).toContainText('108 100 €')
  await expect(boardTotals(page)).toContainText('28 950 €')

  const order = ['Déploiement multi-sites', 'Caisse et fidélité', 'Dossiers patients', 'Planning des chantiers', 'Commandes en ligne', 'Audit informatique']
  await expectCards(page, 'Gagnée', order)
  await page.reload()
  await expectCards(page, 'Gagnée', order)
  await expect(card(page, 'Déploiement multi-sites')).toContainText(`100 %Conclue ${french(inDays(0))}`)

  await page.goto('/affaires')
  for (const text of ['Gagnée', '100 %', french(inDays(0))]) {
    await expect(row(page, 'Déploiement multi-sites')).toContainText(text)
  }
  await page.getByRole('link', { name: 'Déploiement multi-sites' }).click()
  await expect(timeline(page).first()).toContainText('Passée de Négociation à Gagnée')
})

test('au milieu et en bas d’une autre colonne', async ({ page }) => {
  await dragAndDrop(page, 'Refonte du site de vente', card(page, 'Suivi des livraisons'), 100)
  await expectCards(page, 'Qualifiée', ['Suivi des livraisons', 'Refonte du site de vente', 'Formation des équipes'])
  // Sous la dernière carte, dans la partie vide de la colonne.
  await dragAndDrop(page, 'Contrat de maintenance annuel', card(page, 'Formation des équipes'), 160)
  const order = ['Suivi des livraisons', 'Refonte du site de vente', 'Formation des équipes', 'Contrat de maintenance annuel']
  await expectCards(page, 'Qualifiée', order)
  await page.reload()
  await expectCards(page, 'Qualifiée', order)
  await expect(cards(page, 'Nouvelle')).toHaveCount(0)
})

test('vers une colonne vide', async ({ page }) => {
  await dragAndDrop(page, 'Déploiement multi-sites', card(page, 'Gestion des stocks'))
  await expect(cards(page, 'Négociation')).toHaveCount(0)
  await dragAndDrop(page, 'Suivi des livraisons', column(page, 'Négociation'))
  await expectCards(page, 'Négociation', ['Suivi des livraisons'])
  await expectTotals(page, 'Négociation', '32 000 €', '19 200 €')
  await page.reload()
  await expectCards(page, 'Négociation', ['Suivi des livraisons'])
})

test('dans sa propre colonne, seule la place change', async ({ page }) => {
  await dragAndDrop(page, 'Caisse et fidélité', card(page, 'Planning des chantiers'))
  const order = ['Dossiers patients', 'Planning des chantiers', 'Caisse et fidélité', 'Commandes en ligne', 'Audit informatique']
  await expectCards(page, 'Gagnée', order)
  await page.reload()
  await expectCards(page, 'Gagnée', order)
  await card(page, 'Caisse et fidélité').getByRole('link').click()
  await expect(timeline(page)).toHaveCount(2)
})

test('les totaux ne changent qu’au dépôt, avant la réponse du serveur', async ({ page }) => {
  let release = () => {}
  const held = new Promise<void>((resolve) => (release = resolve))
  await page.route('**/api/deals/*/move', async (route) => {
    await held
    await route.continue()
  })
  await drag(page, 'Gestion des stocks', card(page, 'Refonte du site de vente'))
  await expectTotals(page, 'Proposition', '2', '46 400 €')
  await page.mouse.up()
  await expectTotals(page, 'Proposition', '1', '27 500 €')
  await expectTotals(page, 'Nouvelle', '3', '41 800 €')
  await expect(card(page, 'Gestion des stocks')).toContainText('10 %')
  const response = moved(page)
  release()
  await response
  await expectTotals(page, 'Nouvelle', '3', '41 800 €')
})

test('un échec ramène la carte et les totaux, avec un message', async ({ page, allowStatus }) => {
  allowStatus(500)
  await page.route('**/api/deals/*/move', (route) =>
    route.fulfill({ status: 500, json: { errors: { request: "Une erreur est survenue. Rien n'a été enregistré." } } }),
  )
  await drag(page, 'Gestion des stocks', card(page, 'Refonte du site de vente'))
  await page.mouse.up()
  await expect(page.getByText("Le déplacement n'a pas été enregistré.")).toBeVisible()
  await expectCards(page, 'Proposition', ['Gestion des stocks', 'Gestion des rendez-vous'])
  await expectTotals(page, 'Proposition', '2', '46 400 €')
  await expectTotals(page, 'Nouvelle', '2', '22 900 €')
})

test('un rechargement pendant l’enregistrement ne fait pas revenir la carte', async ({ page }) => {
  let release = () => {}
  const held = new Promise<void>((resolve) => (release = resolve))
  await page.route('**/api/deals/*/move', async (route) => {
    await held
    await route.continue()
  })
  let reads = 0
  page.on('request', (request) => {
    if (request.method() === 'GET' && request.url().endsWith('/api/deals')) reads += 1
  })
  await drag(page, 'Gestion des stocks', card(page, 'Refonte du site de vente'))
  await page.mouse.up()
  await expect(cards(page, 'Nouvelle')).toHaveCount(3)
  // Note chaque passage de la carte dans son ancienne colonne, même bref.
  await page.evaluate(() => {
    const state = window as unknown as { returns: number }
    state.returns = 0
    new MutationObserver(() => {
      if (document.querySelector('section[aria-label="Proposition"] [aria-label="Gestion des stocks"]')) state.returns += 1
    }).observe(document.body, { childList: true, subtree: true })
    // La fenêtre redevient active : en temps normal, tout se recharge.
    window.dispatchEvent(new Event('visibilitychange'))
    window.dispatchEvent(new Event('focus'))
  })
  expect(reads).toBe(0)
  const reloaded = page.waitForResponse((r) => r.request().method() === 'GET' && r.url().endsWith('/api/deals'))
  release()
  await reloaded
  await expect(cards(page, 'Nouvelle')).toHaveCount(3)
  expect(reads).toBe(1)
  expect(await page.evaluate(() => (window as unknown as { returns: number }).returns)).toBe(0)
})

test('plusieurs déplacements rapides sont tous conservés', async ({ page }) => {
  await page.route('**/api/deals/*/move', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 300))
    await route.continue()
  })
  // Chacune se place juste au-dessus de la même carte.
  for (const name of ['Suivi des livraisons', 'Gestion des stocks', 'Déploiement multi-sites']) {
    await drag(page, name, card(page, 'Refonte du site de vente'), -20)
    await page.mouse.up()
  }
  const order = ['Suivi des livraisons', 'Gestion des stocks', 'Déploiement multi-sites', 'Refonte du site de vente', 'Contrat de maintenance annuel']
  await expectCards(page, 'Nouvelle', order)
  await expect.poll(async () => {
    const deals = (await (await page.request.get('/api/deals')).json()) as { name: string; stage: string }[]
    return deals.filter(({ stage }) => stage === 'new').map(({ name }) => name)
  }).toEqual(order)
  await page.reload()
  await expectCards(page, 'Nouvelle', order)
})

test('au clavier : autre colonne, colonne vide et même colonne', async ({ page }) => {
  const press = async (...keys: string[]) => {
    for (const key of keys) {
      await page.keyboard.press(key)
      // dnd-kit mesure les cartes à l'image suivante.
      await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))))
    }
  }
  const take = async (name: string) => {
    await page.getByRole('button', { name: `Déplacer ${name}` }).focus()
    await press('Space')
    await expect(page.locator('.deal-card.floating')).toBeVisible()
  }
  const drop = async () => {
    const response = moved(page)
    await press('Space')
    expect((await response).status()).toBe(200)
  }
  await take('Déploiement multi-sites')
  await press('ArrowRight')
  await drop()
  await expectCards(page, 'Négociation', [])
  await expect(cards(page, 'Gagnée').first()).toHaveAccessibleName('Déploiement multi-sites')

  await take('Gestion des stocks')
  await press('ArrowRight')
  await drop()
  await expectCards(page, 'Négociation', ['Gestion des stocks'])

  await take('Suivi des livraisons')
  await press('ArrowDown')
  await drop()
  await expectCards(page, 'Qualifiée', ['Formation des équipes', 'Suivi des livraisons'])

  await take('Refonte du site de vente')
  await press('ArrowRight', 'Escape')
  await expectCards(page, 'Nouvelle', ['Refonte du site de vente', 'Contrat de maintenance annuel'])
  await page.reload()
  await expectCards(page, 'Négociation', ['Gestion des stocks'])
  await expectCards(page, 'Qualifiée', ['Formation des équipes', 'Suivi des livraisons'])
})

test('déposer hors du tableau ne change rien', async ({ page }) => {
  let moves = 0
  page.on('request', (request) => void (request.url().endsWith('/move') && (moves += 1)))
  await drag(page, 'Gestion des stocks', page.locator('.brand'))
  await page.mouse.up()
  await expectCards(page, 'Proposition', ['Gestion des stocks', 'Gestion des rendez-vous'])
  expect(moves).toBe(0)
})

test('un clic ouvre l’affaire', async ({ page }) => {
  await card(page, 'Gestion des stocks').getByText('Brasserie du Vieux Port').click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Gestion des stocks')
})

test('ajouter une affaire dans une colonne', async ({ page }) => {
  await page.getByRole('button', { name: 'Ajouter une affaire : Négociation' }).click()
  await expect(dialog(page).getByRole('combobox', { name: 'Étape' })).toHaveText('Négociation')
  await dialog(page).getByLabel('Nom').fill('Borne de commande')
  await dialog(page).getByLabel('Valeur').fill('1000')
  await choose(page, 'Organisation', 'Maison Solène')
  await save(page)
  await expectCards(page, 'Négociation', ['Borne de commande', 'Déploiement multi-sites'])
  await expectTotals(page, 'Négociation', '2', '47 000 €', '28 200 €')
  await page.reload()
  await expectCards(page, 'Négociation', ['Borne de commande', 'Déploiement multi-sites'])
  await expect(card(page, 'Borne de commande')).toContainText('60 %')
})

test('les affaires en retard se démarquent, et une affaire rouverte le signale', async ({ page }) => {
  await expect(page.getByRole('article').filter({ hasText: 'En retard' })).toHaveCount(2)
  await dragAndDrop(page, 'Entrepôt connecté', card(page, 'Refonte du site de vente'))
  await expect(card(page, 'Entrepôt connecté')).toContainText('En retard')
  await page.getByRole('button', { name: 'Modifier la date' }).click()
  await dialog(page).getByLabel('Conclusion prévue').fill(inDays(15))
  await save(page)
  await expect(card(page, 'Entrepôt connecté')).toContainText(french(inDays(15)))
  await expect(card(page, 'Entrepôt connecté')).not.toContainText('En retard')
})
