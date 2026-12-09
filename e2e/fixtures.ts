import { test as base, expect, type Page } from '@playwright/test'

/**
 * Every spec imports `test` from here. The page fails the test on any console error or
 * warning, any uncaught page error, and any request that leaves localhost (R3, R6).
 */
export const test = base.extend<{ page: Page; allowConsole: RegExp[] }>({
  /** Console messages a test expects, such as the browser's own line for a 404 it asks for. */
  allowConsole: [[], { option: true }],
  page: async ({ page, allowConsole }, use) => {
    const problems: string[] = []
    page.on('console', (msg) => {
      if (msg.type() !== 'error' && msg.type() !== 'warning') return
      if (allowConsole.some((re) => re.test(msg.text()))) return
      problems.push(`console ${msg.type()}: ${msg.text()}`)
    })
    page.on('pageerror', (err) => problems.push(`page error: ${err.message}`))
    await page.route(/^(?!https?:\/\/(127\.0\.0\.1|localhost)[:/]).*/, (route) => {
      problems.push(`external request: ${route.request().url()}`)
      return route.abort()
    })
    await use(page)
    expect(problems, 'no console errors, warnings or external requests').toEqual([])
  },
})

export { expect }
