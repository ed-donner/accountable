import { test, expect } from './fixtures'
import { navigate, openForm, openRecord, save } from './helpers'

test('sample data, local fonts, persistence across restart, and explicit reset', async ({ page, services }) => {
  const errors: string[] = []
  const remote: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()) })
  page.on('request', (request) => {
    const url = new URL(request.url())
    if ((url.protocol === 'http:' || url.protocol === 'https:') && url.origin !== services.url) remote.push(url.href)
  })
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Dashboard', level: 1 })).toBeVisible()
  await expect(page.getByRole('region', { name: 'Expected revenue' })).toContainText('USD')
  expect(await page.evaluate(async () => {
    await document.fonts.ready
    const faces = await Promise.all([
      document.fonts.load('600 16px "Instrument Sans"'),
      document.fonts.load('600 16px "JetBrains Mono"'),
    ])
    return faces.every((loaded) => loaded.some((face) => face.status === 'loaded'))
  })).toBe(true)
  expect(await page.evaluate(() => performance.getEntriesByType('resource')
    .filter((item) => item.name.includes('.woff2')).every((item) => new URL(item.name).origin === location.origin))).toBe(true)

  for (const [section, name] of [
    ['Organizations', 'Northstar Supply'], ['Contacts', 'Maya Chen'], ['Deals', 'Inventory rollout'], ['Pipeline', 'Inventory rollout'],
  ]) {
    await navigate(page, section)
    await expect(page.getByRole('link', { name, exact: true }).first()).toBeVisible()
  }

  await openRecord(page, 'Organizations', 'Northstar Supply')
  const editor = await openForm(page, page.getByRole('button', { name: 'Edit Northstar Supply' }), 'Edit organization')
  await editor.getByLabel('Name', { exact: true }).fill('Northstar Supply East')
  await save(editor)
  await expect(page.getByRole('heading', { name: 'Northstar Supply East' })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Northstar Supply East' })).toBeVisible()
  const recordUrl = page.url()
  await page.goto('about:blank')
  await services.restart()
  await page.goto(recordUrl)
  await expect(page.getByRole('heading', { name: 'Northstar Supply East' })).toBeVisible()

  await services.reset()
  await page.goto('/organizations')
  await expect(page.getByRole('link', { name: 'Northstar Supply', exact: true })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Northstar Supply East' })).toHaveCount(0)
  expect(remote).toEqual([])
  expect(errors).toEqual([])
})
