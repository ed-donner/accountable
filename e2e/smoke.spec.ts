import { test, expect } from './fixtures'

test('opening the app lands on the dashboard with the rail (R1)', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Dashboard')
  await expect(page.getByRole('navigation', { name: 'Main' })).toBeVisible()
})

test('every rail link opens its section', async ({ page }) => {
  await page.goto('/')
  const nav = page.getByRole('navigation', { name: 'Main' })
  for (const [label, path, title] of [
    ['Pipeline', '/pipeline', 'Pipeline'],
    ['Deals', '/deals', 'Deals'],
    ['Contacts', '/contacts', 'Contacts'],
    ['Orgs', '/organizations', 'Organizations'],
    ['Home', '/', 'Dashboard'],
  ]) {
    await nav.getByRole('link', { name: label }).click()
    await expect(page).toHaveURL(new RegExp(`${path === '/' ? '/$' : path}`))
    await expect(page.getByRole('heading', { level: 1 })).toContainText(title)
  }
})
