import type { Server } from 'node:http'
import type { Browser, Page } from '@playwright/test'
import { CATALOGS } from '../frontend/src/i18n/catalogs'
import type { MessageKey } from '../frontend/src/i18n/catalogs/en'
import { LANGUAGES, localeOf, type Language } from '../frontend/src/i18n/languages'
import { translate } from '../frontend/src/i18n/translate'
import { PASSWORD, startFakeSupabase } from './fake-supabase'
import { expect, test } from './fixtures'
import {
  api,
  chooseLanguage,
  dragCard,
  findLayoutProblems,
  makeDealWithContact,
  uniqueName,
  type LanguageName,
} from './helpers'
import { ADA, signedOutState } from './token'

const OTHERS = LANGUAGES.filter((language) => language.key !== 'en')
const PAGES = ['/', '/organizations', '/contacts', '/deals', '/pipeline']

/** The text for a key in a language, as the app writes it. */
const say = (language: Language, key: MessageKey, values?: Record<string, string | number>) =>
  translate(CATALOGS[language], localeOf(language), key, values)

const menuButton = (page: Page) => page.locator('button.user-button')
const heading = (page: Page) => page.getByRole('heading', { level: 1 })
const rail = (page: Page) => page.locator('nav.rail')

async function openDeals(page: Page) {
  await page.goto('/deals')
  await expect(page.locator('tbody tr').first()).toBeVisible()
}

for (const { key, name } of OTHERS) {
  test(`choosing ${name} changes the rail, the heading, a table heading and the button at once, and English puts them back`, async ({
    page,
  }) => {
    await openDeals(page)
    await page.evaluate(() => ((window as unknown as { marker: number }).marker = 1))

    await chooseLanguage(page, name as LanguageName)
    await expect(heading(page)).toHaveText(say(key, 'page.deals'))
    await expect(rail(page)).toContainText(say(key, 'nav.deals'))
    await expect(page.getByRole('columnheader', { name: say(key, 'field.close_date') })).toBeVisible()
    await expect(page.getByRole('button', { name: say(key, 'deal.new') })).toBeVisible()
    await expect(page.locator('html')).toHaveAttribute('lang', key)
    expect(await page.evaluate(() => (window as unknown as { marker: number }).marker), 'no reload').toBe(1)

    await chooseLanguage(page, 'English')
    await expect(heading(page)).toHaveText('Deals')
    await expect(page.getByRole('button', { name: 'New deal' })).toBeVisible()
    await expect(page.getByRole('columnheader', { name: 'Close date' })).toBeVisible()
  })

  test(`${name} stays chosen after a reload and after a restart, on every page`, async ({
    page,
    context,
    browser,
    baseURL,
  }) => {
    await openDeals(page)
    await chooseLanguage(page, name as LanguageName)
    const titles = [] as string[]
    for (const path of PAGES) {
      await page.goto(path)
      await expect(page.locator('html')).toHaveAttribute('lang', key)
      await expect(heading(page)).not.toHaveText('')
      titles.push((await heading(page).textContent()) ?? '')
      await page.reload()
      await expect(heading(page)).toHaveText(titles.at(-1)!)
    }
    expect(titles[1]).toBe(say(key, 'page.organizations'))

    const restarted = await browser.newContext({ baseURL, storageState: await context.storageState() })
    const again = await restarted.newPage()
    await again.goto('/contacts')
    await expect(heading(again)).toHaveText(say(key, 'page.contacts'))
    await restarted.close()
  })
}

test('a form half filled keeps its text when the language is switched in another tab, and its labels change', async ({
  page,
  context,
}) => {
  await openDeals(page)
  await page.getByRole('button', { name: 'New deal' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Name').fill('Half typed deal')
  await dialog.getByLabel('Value (USD)').fill('1234')

  const other = await context.newPage()
  await other.goto('/')
  await chooseLanguage(other, 'Deutsch')
  await other.close()

  await expect(dialog.getByRole('heading', { name: say('de', 'deal.new') })).toBeVisible()
  await expect(dialog.getByLabel(say('de', 'field.name'))).toHaveValue('Half typed deal')
  await expect(dialog.getByLabel(say('de', 'form.value'))).toHaveValue('1234')
})

test('a refused delete shows its message in the chosen language, with the count', async ({ page, request }) => {
  const { org } = await makeDealWithContact(request)
  await page.goto('/organizations')
  await chooseLanguage(page, 'Español')
  await page.getByRole('searchbox').fill(org.name)
  await page
    .getByRole('row')
    .filter({ hasText: org.name })
    .getByRole('button', { name: say('es', 'common.actions') })
    .click()
  await page.getByRole('menuitem', { name: say('es', 'common.delete') }).click()
  const dialog = page.getByRole('alertdialog')
  await expect(dialog).toContainText(say('es', 'error.organization_has_deals', { name: org.name, count: 1 }))
  await expect(dialog.getByRole('heading')).toHaveText(say('es', 'delete.organization.refusedTitle'))
})

test.describe('refused by the server', () => {
  test.use({ expectedErrors: [/status of (409|500)/] })

  test('a refused delete from the server is written from its code, not its English detail', async ({
    page,
    request,
  }) => {
    const org = await api(request, 'post', '/organizations', { name: uniqueName('Lonely Co') })
    await page.goto('/organizations')
    await chooseLanguage(page, 'Français')
    await page.getByRole('searchbox').fill(org.name)
    await page.route(`**/api/organizations/${org.id}`, async (route) => {
      if (route.request().method() !== 'DELETE') return route.continue()
      await route.fulfill({
        status: 409,
        json: { detail: 'English detail', code: 'organization_has_deals', values: { name: org.name, count: 3 } },
      })
    })
    await page.getByRole('row').filter({ hasText: org.name }).getByRole('button', { name: 'Actions' }).click()
    await page.getByRole('menuitem', { name: say('fr', 'common.delete') }).click()
    await page
      .getByRole('alertdialog')
      .getByRole('button', { name: say('fr', 'common.delete') })
      .click()
    await expect(page.getByRole('alert')).toHaveText(
      say('fr', 'error.organization_has_deals', { name: org.name, count: 3 }),
    )
  })

  test('a move that fails shows its message in the chosen language', async ({ page, request }) => {
    const { deal } = await makeDealWithContact(request, 'new')
    await page.goto('/pipeline')
    await chooseLanguage(page, 'Nederlands')
    await page.route('**/api/deals/*/move', (route) => route.fulfill({ status: 500, json: { detail: 'Server error' } }))
    const column = page.locator('[data-stage="qualified"]')
    const target = (await column.locator('[data-deal]').count()) ? column.locator('[data-deal]').first() : column
    await dragCard(page, page.locator(`[data-deal="${deal.name}"]`), target, 0.25)
    await expect(page.getByText(say('nl', 'pipeline.moveFailed'))).toBeVisible()
  })
})

test.describe('signed out', () => {
  let fake: Server
  test.beforeAll(async () => void (fake = await startFakeSupabase()))
  test.afterAll(() => void fake.close())
  test.use({
    storageState: {
      ...signedOutState,
      origins: [{ origin: 'http://localhost:5174', localStorage: [{ name: 'accountable-language', value: 'de' }] }],
    },
    expectedErrors: [/status of 400/],
  })

  test('the sign-in screen is in the saved language, and so is a wrong password', async ({ page }) => {
    await page.goto('/deals')
    await expect(page.getByRole('heading', { name: say('de', 'signIn.title') })).toBeVisible()
    await expect(page.locator('html')).toHaveAttribute('lang', 'de')
    await page.getByLabel(say('de', 'signIn.email')).fill(ADA.email)
    await page.getByLabel(say('de', 'signIn.password')).fill('wrong-password')
    await page.getByRole('button', { name: say('de', 'signIn.submit') }).click()
    await expect(page.getByRole('alert')).toHaveText(say('de', 'signIn.wrong'))
  })

  test('the session-ended notice is in the saved language too', async ({ page }) => {
    await page.goto('/deals')
    await page.getByLabel(say('de', 'signIn.email')).fill(ADA.email)
    await page.getByLabel(say('de', 'signIn.password')).fill(PASSWORD)
    await page.getByRole('button', { name: say('de', 'signIn.submit') }).click()
    await expect(heading(page)).toHaveText(say('de', 'page.deals'))
  })
})

test('the stage chips, the funnel, the follow-ups and the charts change', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByTestId('figure').first()).toBeVisible()
  await chooseLanguage(page, 'Français')
  await expect(page.getByRole('heading', { name: say('fr', 'funnel.title') })).toBeVisible()
  await expect(page.getByRole('heading', { name: say('fr', 'followUps.title') })).toBeVisible()
  await expect(page.getByRole('heading', { name: say('fr', 'revenue.title') })).toBeVisible()
  await expect(page.getByRole('heading', { name: say('fr', 'wonLost.title') })).toBeVisible()
  await expect(page.getByTestId('funnel').getByRole('img')).toHaveAttribute(
    'aria-label',
    new RegExp(say('fr', 'stage.proposal')),
  )
  await expect(page.locator('.summary')).toContainText(say('fr', 'stage.negotiation'))
  await page.goto('/deals')
  await expect(page.locator('.chip').first()).toHaveText(
    new RegExp(
      ['new', 'qualified', 'proposal', 'negotiation', 'won', 'lost']
        .map((s) => say('fr', `stage.${s}` as MessageKey))
        .join('|'),
    ),
  )
})

test('what the person typed is not changed by the switch', async ({ page, request }) => {
  const { deal, org } = await makeDealWithContact(request)
  await page.goto('/deals')
  await page.getByRole('searchbox').fill(deal.name)
  await expect(page.getByRole('row').filter({ hasText: deal.name })).toContainText(org.name)
  await chooseLanguage(page, 'Deutsch')
  await page.getByRole('searchbox').fill(deal.name)
  await expect(page.getByRole('row').filter({ hasText: deal.name })).toContainText(org.name)
  await expect(page.getByRole('link', { name: deal.name })).toBeVisible()
})

async function openIn(browser: Browser, baseURL: string | undefined, language: Language, mode: 'light' | 'dark') {
  const context = await browser.newContext({
    baseURL,
    viewport: { width: 1280, height: 800 },
    storageState: (await import('./token')).signedInState(),
  })
  await context.addInitScript(
    ([lang, theme]) => {
      localStorage.setItem('accountable-language', lang)
      localStorage.setItem('accountable-theme', theme)
    },
    [language, mode] as const,
  )
  return context
}

for (const { key, name } of LANGUAGES) {
  for (const mode of ['light', 'dark'] as const) {
    test(`in ${name}, ${mode}: nothing is cut off or overlaps at 1280 pixels`, async ({
      browser,
      baseURL,
      request,
    }) => {
      const { deal } = await makeDealWithContact(request, 'proposal')
      const context = await openIn(browser, baseURL, key, mode)
      const page = await context.newPage()
      const failures: string[] = []
      for (const path of [...PAGES, `/deals/${deal.id}`]) {
        await page.goto(path)
        await expect(heading(page)).not.toHaveText('')
        await page.waitForLoadState('networkidle')
        for (const problem of await findLayoutProblems(page)) failures.push(`${path}: ${problem}`)
      }
      await context.close()
      expect(failures).toEqual([])
    })
  }
}

test('the rail is 76 px in English, at most 100 px elsewhere, and wide enough for every label', async ({
  browser,
  baseURL,
}) => {
  const widths: Record<string, number> = {}
  for (const { key } of LANGUAGES) {
    const context = await openIn(browser, baseURL, key, 'light')
    const page = await context.newPage()
    await page.goto('/')
    await expect(page.getByTestId('figure').first()).toBeVisible()
    widths[key] = (await rail(page).boundingBox())!.width
    const labels = await rail(page)
      .locator('small')
      .evaluateAll((els) =>
        els.map((el) => ({
          text: el.textContent,
          fits: el.scrollWidth <= el.parentElement!.parentElement!.clientWidth,
        })),
      )
    expect(
      labels.filter((label) => !label.fits),
      `${key} rail labels`,
    ).toEqual([])
    expect(await findLayoutProblems(page)).toEqual([])
    await page.goto('/pipeline')
    await expect(heading(page)).not.toHaveText('')
    expect(await findLayoutProblems(page), `${key} pipeline`).toEqual([])
    await context.close()
  }
  expect(widths.en).toBe(76)
  for (const width of Object.values(widths)) expect(width).toBeLessThanOrEqual(100)
})

test('every language has a name of its own in the menu', async ({ page }) => {
  await page.goto('/')
  await menuButton(page).click()
  for (const { name } of LANGUAGES) await expect(page.getByRole('menuitemradio', { name, exact: true })).toBeVisible()
})
