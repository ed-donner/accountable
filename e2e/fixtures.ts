import { test as base, expect } from '@playwright/test'
import { TestServer } from './server.ts'

interface Fixtures {
  /** Admet les messages que Chrome écrit pour ces réponses, provoquées exprès par le test. */
  allowStatus: (...statuses: number[]) => void
}

export const test = base.extend<Fixtures, { server: TestServer }>({
  server: [
    async ({}, use, info) => {
      const server = new TestServer(info.parallelIndex)
      await server.start()
      await use(server)
      await server.stop()
    },
    { scope: 'worker', timeout: 60_000 },
  ],
  baseURL: async ({ server }, use) => use(server.url),

  // Automatique : données d'exemple avant chaque test, puis aucune erreur de console
  // et aucune requête hors de cet ordinateur pendant le test.
  allowStatus: [
    async ({ page, server }, use) => {
      await server.seed()
      const allowed = new Set<number>()
      const problems: string[] = []
      page.on('pageerror', (error) => problems.push(`Exception : ${error.message}`))
      page.on('console', (message) => {
        if (message.type() !== 'error' && message.type() !== 'warning') return
        const status = /^Failed to load resource: .*status of (\d+)/.exec(message.text())?.[1]
        if (!status || !allowed.has(Number(status))) problems.push(`Console : ${message.text()}`)
      })
      page.on('request', (request) => {
        const url = new URL(request.url())
        if (url.protocol.startsWith('http') && url.origin !== server.url) problems.push(`Internet : ${url.href}`)
      })
      await use((...statuses) => statuses.forEach((status) => allowed.add(status)))
      expect(problems).toEqual([])
    },
    { auto: true },
  ],
})

export { expect }
