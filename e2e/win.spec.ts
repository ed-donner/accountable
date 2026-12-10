import { expect, test } from './fixtures'
import { dollars, dragToColumn, makeDealWithContact } from './helpers'

test('winning a deal changes the dashboard and makes the contact a customer', async ({ page, request }) => {
  const { deal, contact } = await makeDealWithContact(request, 'negotiation', 7777)
  await page.goto('/')
  const figure = (label: string) => page.getByTestId('figure').filter({ hasText: label }).locator('.figure-value')
  await expect(figure('Open pipeline')).toBeVisible()
  const revenue = await dollars(figure('Revenue won this month'))
  const open = await dollars(figure('Open pipeline'))

  await dragToColumn(page, deal.name, 'won')

  await page.getByRole('link', { name: 'Home' }).click()
  await expect(figure('Revenue won this month')).toHaveText(`$${(revenue + 7777).toLocaleString('en-US')}`)
  await expect(figure('Open pipeline')).toHaveText(`$${(open - 7777).toLocaleString('en-US')}`)

  await page.goto(`/contacts/${contact.id}`)
  await expect(page.locator('.page-header')).toContainText('Customer')
})
