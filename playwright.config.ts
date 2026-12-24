import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  workers: 2,
  timeout: 60_000,
  use: {
    channel: 'chrome',
    actionTimeout: 12_000,
    headless: process.env.ACCOUNTABLE_HEADED !== '1',
    viewport: { width: 1280, height: 900 },
    trace: 'retain-on-failure',
    launchOptions: process.env.ACCOUNTABLE_OFFLINE === '1' ? {
      args: [
        '--disable-background-networking',
        '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1, EXCLUDE localhost',
      ],
    } : undefined,
  },
})
