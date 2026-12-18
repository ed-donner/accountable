import { test as base, expect, type APIRequestContext } from '@playwright/test'
import { authHeaders } from './token'

/** Playwright's test, failing on any console error or uncaught page error. */
export const test = base.extend<{ consoleErrors: string[]; expectedErrors: RegExp[]; request: APIRequestContext }>({
  /** Console errors a test expects, such as the 401 it provokes on purpose. */
  expectedErrors: [[], { option: true }],
  /** The `request` helpers call the API signed in as Ada Tester, as the browser does. */
  request: async ({ playwright, baseURL }, use) => {
    const context = await playwright.request.newContext({ baseURL, extraHTTPHeaders: authHeaders() })
    await use(context)
    await context.dispose()
  },
  consoleErrors: [
    async ({ page, expectedErrors }, use) => {
      const errors: string[] = []
      page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
      page.on('pageerror', (e) => errors.push(e.message))
      await use(errors)
      const unexpected = errors.filter((e) => !expectedErrors.some((pattern) => pattern.test(e)))
      expect(unexpected, 'browser console errors').toEqual([])
    },
    { auto: true },
  ],
})

export { expect }
