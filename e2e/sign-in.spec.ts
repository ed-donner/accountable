import type { Server } from 'node:http'
import type { Page } from '@playwright/test'
import { startFakeSupabase, PASSWORD } from './fake-supabase'
import { expect, test } from './fixtures'
import { api } from './helpers'
import { ADA, sessionFor, signedInState, signedOutState } from './token'

let fake: Server
test.beforeAll(async () => void (fake = await startFakeSupabase()))
test.afterAll(() => void fake.close())

const heading = (page: Page) => page.getByRole('heading', { name: 'Sign in to Accountable' })
const nav = (page: Page) => page.getByRole('navigation', { name: 'Sections' })

async function signOut(page: Page) {
  await page.getByRole('button', { name: 'Account menu' }).click()
  await page.getByRole('menuitem', { name: 'Sign out' }).click()
}

async function signIn(page: Page, password: string) {
  await page.getByLabel('Email').fill(ADA.email)
  await page.getByLabel('Password').fill(password)
  await page.getByRole('button', { name: 'Sign in' }).click()
}

test.describe('signed out', () => {
  test.use({ storageState: signedOutState })

  test('every address shows only the sign-in screen, and the API refuses a call with no token', async ({
    page,
    request,
    playwright,
    baseURL,
  }) => {
    const deal = await api(request, 'get', '/deals').then((deals) => deals[0])
    for (const path of ['/', '/deals', `/deals/${deal.id}`]) {
      await page.goto(path)
      await expect(heading(page)).toBeVisible()
      await expect(nav(page)).toHaveCount(0)
      await expect(page.getByRole('main').getByRole('heading')).toHaveCount(1)
    }
    const anonymous = await playwright.request.newContext({ baseURL })
    expect((await anonymous.get('/api/deals')).status()).toBe(401)
    expect((await anonymous.get('/api/health')).status()).toBe(200)
    await anonymous.dispose()
  })

  test('signing in from a deal’s address lands on that deal', async ({ page, request }) => {
    const deal = await api(request, 'get', '/deals').then((deals) => deals[0])
    await page.goto(`/deals/${deal.id}`)
    await signIn(page, PASSWORD)
    await expect(page.getByRole('heading', { level: 1, name: deal.name })).toBeVisible()
    await expect(page).toHaveURL(`/deals/${deal.id}`)
  })

  test.describe('a wrong password', () => {
    test.use({ expectedErrors: [/status of 400/] })

    test('shows its message and stays on the sign-in screen', async ({ page }) => {
      await page.goto('/deals')
      await signIn(page, 'wrong-password')
      await expect(page.getByRole('alert')).toHaveText('Wrong email or password')
      await expect(heading(page)).toBeVisible()
    })
  })
})

test('a reload and a restarted browser keep the session, and signing out ends it', async ({
  page,
  context,
  browser,
  baseURL,
}) => {
  await page.goto('/deals')
  await expect(nav(page)).toBeVisible()
  await page.reload()
  await expect(nav(page)).toBeVisible()

  const restarted = await browser.newContext({ baseURL, storageState: await context.storageState() })
  const again = await restarted.newPage()
  await again.goto('/deals')
  await expect(nav(again)).toBeVisible()
  await restarted.close()

  await signOut(page)
  await expect(heading(page)).toBeVisible()
  await expect(page.getByText('Your session has ended')).toHaveCount(0)
  await page.reload()
  await expect(heading(page)).toBeVisible()
})

test.describe('a session that has ended', () => {
  test.use({ expectedErrors: [/status of (400|401)/] })

  test.describe('the backend refuses the token', () => {
    test.use({ storageState: signedInState(sessionFor(ADA, 3600, -60)) })

    test('goes back to the sign-in screen with the reason, at the same address', async ({ page }) => {
      await page.goto('/deals')
      await expect(heading(page)).toBeVisible()
      await expect(page.getByText('Your session has ended. Sign in again.')).toBeVisible()
      await expect(page).toHaveURL('/deals')
    })
  })

  test.describe('the stored session is out of date and can’t be renewed', () => {
    test.use({ storageState: signedInState(sessionFor(ADA, -60)) })

    test('shows the sign-in screen at the same address', async ({ page }) => {
      await page.goto('/contacts')
      await expect(heading(page)).toBeVisible()
      await expect(page).toHaveURL('/contacts')
    })
  })
})
