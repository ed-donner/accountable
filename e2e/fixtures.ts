import { createServer } from 'node:net'
import { setTimeout as delay } from 'node:timers/promises'
import { test as base, expect } from '@playwright/test'
import { start as startProcess, startApi, startWeb } from '../scripts/processes.mjs'

async function reservePort() {
  const server = createServer()
  await new Promise<void>((ready, fail) => {
    server.once('error', fail)
    server.listen(0, '127.0.0.1', ready)
  })
  const address = server.address()
  if (!address || typeof address === 'string') throw new Error('Could not reserve a loopback port')
  return { port: address.port, release: () => new Promise<void>((done) => server.close(() => done())) }
}

interface Services {
  url: string
  restart: () => Promise<void>
  reset: () => Promise<void>
}

export const test = base.extend<{ services: Services }>({
  services: async ({}, use, testInfo) => {
    const ports = [await reservePort(), await reservePort()]
    const [api, web] = ports
    const url = `http://127.0.0.1:${web.port}`
    const env = {
      ...process.env,
      ACCOUNTABLE_API_PORT: String(api.port),
      ACCOUNTABLE_WEB_PORT: String(web.port),
      ACCOUNTABLE_DB_PATH: testInfo.outputPath('isolated.db'),
      ACCOUNTABLE_VITE_CACHE_DIR: testInfo.outputPath('vite'),
    }
    await Promise.all(ports.map((port) => port.release()))

    let children: ReturnType<typeof startApi>[] = []
    async function stop() {
      for (const service of children) service.child.kill()
      await Promise.all(children.map((service) => service.finished))
      children = []
    }

    async function start() {
      children = [startWeb(env, 'pipe'), startApi(env, 'pipe')]
      let output = ''
      const record = (chunk: Buffer) => { output = (output + chunk.toString()).slice(-3500) }
      for (const { child } of children) {
        child.stdout?.on('data', record)
        child.stderr?.on('data', record)
      }
      const exited = Promise.race(children.map((service) => service.finished)).then((status) => {
        throw new Error(`A local service exited with status ${status}\n${output}`)
      })
      async function waitForHealth() {
        for (let attempts = 0; attempts < 80; attempts++) {
          const response = await fetch(url + '/api/health', { signal: AbortSignal.timeout(650) }).catch(() => undefined)
          if (response?.ok && (await response.json()).status === 'ok') return
          await delay(125)
        }
        throw new Error('The API did not become ready through the Vite proxy\n' + output)
      }
      await Promise.race([exited, waitForHealth()])
    }

    async function reset() {
      const status = await startProcess(process.execPath, ['scripts/seed.mjs'], undefined, env).finished
      if (status) throw new Error(`Sample reset failed with status ${status}`)
    }

    try {
      await start()
      await use({ url, reset, restart: async () => { await stop(); await start() } })
    } finally {
      await stop()
    }
  },
  baseURL: async ({ services }, use) => { await use(services.url) },
})

export { expect }
