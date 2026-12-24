import AxeBuilder from '@axe-core/playwright'
import type { Locator, Page } from '@playwright/test'
import { expect, test } from './fixtures.ts'
import { dialog, inDays, names, row } from './helpers.ts'

/** Chaque écran, avec un contenu qui prouve que ses données sont affichées. */
const SCREENS: [path: string, content: (page: Page) => Locator][] = [
  ['/', (page) => page.locator('.recharts-bar-rectangle')],
  ['/organisations', (page) => row(page, 'Maison Solène')],
  ['/organisations/3', (page) => page.locator('.record-list').getByRole('link', { name: 'Karim Benali' })],
  ['/contacts', (page) => row(page, 'Solène Aubry')],
  ['/contacts/1', (page) => page.locator('.details').getByRole('link', { name: 'Maison Solène' })],
  ['/affaires', (page) => row(page, 'Gestion des stocks')],
  ['/affaires/7', (page) => page.locator('.timeline').getByText('Passée de Proposition à Négociation')],
  ['/pipeline', (page) => page.getByRole('article', { name: 'Gestion des stocks' })],
]

// Le premier affichage remplit le cache de Chrome : on mesure ensuite l'usage courant.
test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
})

test('chaque écran s’affiche en moins d’une seconde', async ({ page }) => {
  const measure = async (path: string, how: string, action: () => Promise<unknown>, content: Locator) => {
    const start = performance.now()
    await action()
    await content.first().waitFor()
    const duration = Math.round(performance.now() - start)
    console.log(`    ${path.padEnd(18)} ${how} : ${duration} ms`)
    expect(duration, `${path}, ${how}`).toBeLessThan(1000)
  }
  for (const [path, content] of SCREENS) {
    await measure(path, 'par son adresse', () => page.goto(path), content(page))
  }
  // Par un clic : dans la barre latérale pour une section, dans son tableau pour un enregistrement.
  for (const [path, content] of SCREENS) {
    const [section, id] = path.split('/').slice(1)
    if (id) await page.goto(`/${section}`)
    else await page.goto(path === '/' ? '/pipeline' : '/')
    const link = page.locator(id ? `td a[href="${path}"]` : `nav a[href="${path}"]`)
    await link.waitFor()
    await expect(content(page)).toHaveCount(0)
    await measure(path, 'par un clic', () => link.click(), content(page))
  }
})

for (const width of [1280, 1024]) {
  test(`aucun débordement à ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    for (const [path, content] of SCREENS) {
      await page.goto(path)
      await content(page).first().waitFor()
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
      expect(overflow, path).toBeLessThanOrEqual(0)
    }
  })
}

test('des contenus très longs ne font pas déborder la page', async ({ page, request, baseURL }) => {
  const create = async (kind: string, data: object) => {
    const response = await request.post(`${baseURL}/api/${kind}`, { data })
    expect(response.status()).toBe(201)
    return ((await response.json()) as { id: number }).id
  }
  const word = 'W'.repeat(200)
  const organization_id = await create('organizations', {
    name: word, industry: word, notes: word, website: `https://${'x'.repeat(60)}.example/${word}`,
  })
  const contact_id = await create('contacts', {
    name: word, job_title: word, phone: word, email: `${word}@entreprise.example`, organization_id,
  })
  const links = { organization_id, contact_id, value: '999999999,99', close_date: '2020-01-01' }
  const deal_id = await create('deals', { name: word, ...links })
  await create('deals', { name: word, stage: 'won', ...links })
  await create('activities', {
    deal_id, type: 'note', description: word, occurred_at: `${inDays(0)}T00:00`, follow_up_date: '2020-01-01',
  })
  const paths = ['/', '/organisations', `/organisations/${organization_id}`, '/contacts', `/contacts/${contact_id}`]
  for (const width of [1280, 1024]) {
    await page.setViewportSize({ width, height: 800 })
    for (const path of [...paths, '/affaires', `/affaires/${deal_id}`, '/pipeline']) {
      await page.goto(path)
      await expect(page.getByText(word).first()).toBeVisible()
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
      expect(overflow, `${path} à ${width} px`).toBeLessThanOrEqual(0)
    }
  }
})

async function expectAccessible(page: Page, where: string, ignoredRules: string[] = []) {
  const { violations } = await new AxeBuilder({ page }).disableRules(ignoredRules).analyze()
  const summary = violations.map(({ id, nodes }) => `${id} : ${nodes.map((node) => node.target).join(' | ')}`)
  expect(summary, where).toEqual([])
}

test('chaque écran est accessible, contrastes compris', async ({ page }) => {
  for (const [path, content] of SCREENS) {
    await page.goto(path)
    await content(page).first().waitFor()
    await expectAccessible(page, path)
  }
})

test('les fenêtres sont accessibles', async ({ page, allowStatus }) => {
  allowStatus(422)
  await page.goto('/affaires')
  await page.getByRole('button', { name: 'Nouvelle affaire' }).click()
  await dialog(page).getByRole('button', { name: 'Enregistrer' }).click()
  await expect(dialog(page).getByText('Saisissez un nom.')).toBeVisible()
  await expectAccessible(page, 'formulaire en erreur')
  await dialog(page).getByRole('combobox', { name: 'Étape' }).click()
  await expect(page.getByRole('listbox')).toBeVisible()
  // Une liste déroulante ouverte s'affiche par-dessus la page, hors de ses régions : c'est voulu.
  await expectAccessible(page, 'liste ouverte', ['region'])
  await page.keyboard.press('Escape')
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Supprimer Gestion des stocks' }).click()
  await expect(page.getByRole('alertdialog')).toBeVisible()
  await expectAccessible(page, 'suppression')
})

test('ajouter et supprimer un contact au clavier seul', async ({ page }) => {
  await page.goto('/contacts')
  await expect(names(page)).toHaveCount(15)
  const add = page.getByRole('button', { name: 'Nouveau contact' })
  for (let i = 0; i < 20 && !(await add.evaluate((el) => el === document.activeElement)); i++) {
    await page.keyboard.press('Tab')
  }
  await expect(add).toBeFocused()
  const outline = await add.evaluate((el) => getComputedStyle(el).outlineWidth)
  expect(outline, 'focus visible').toBe('3px')

  await page.keyboard.press('Enter')
  await expect(dialog(page)).toBeVisible()
  await dialog(page).getByLabel('Nom').focus()
  await page.keyboard.type('Clara Clavier')
  await dialog(page).getByRole('combobox', { name: 'Statut' }).focus()
  await page.keyboard.press('Enter')
  // Radix déplace le focus un instant après l'ouverture, une flèche ou la fermeture : on l'attend avant chaque touche.
  await expect(page.getByRole('option', { name: 'Prospect' })).toBeFocused()
  await page.keyboard.press('ArrowDown')
  await expect(page.getByRole('option', { name: 'Qualifié' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(dialog(page).getByRole('combobox', { name: 'Statut' })).toHaveText('Qualifié')
  await expect(dialog(page).getByRole('combobox', { name: 'Statut' })).toBeFocused()
  await dialog(page).getByLabel('Nom').focus()
  await page.keyboard.press('Enter')
  await expect(dialog(page)).toBeHidden()
  await expect(row(page, 'Clara Clavier')).toContainText('Qualifié')
  await expect(add).toBeFocused()

  const remove = page.getByRole('button', { name: 'Supprimer Clara Clavier' })
  await remove.focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('alertdialog')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('alertdialog')).toBeHidden()
  await expect(remove).toBeFocused()
  await page.keyboard.press('Enter')
  await page.getByRole('alertdialog').getByRole('button', { name: 'Supprimer' }).focus()
  await page.keyboard.press('Enter')
  await expect(row(page, 'Clara Clavier')).toHaveCount(0)
})
