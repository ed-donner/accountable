import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: 'e2e',
  globalSetup: './e2e/build.ts',
  // Chaque processus de test a ses propres serveurs, ports et base (e2e/fixtures.ts).
  workers: 4,
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  // En CI, un rapport HTML en plus, téléversé en cas d'échec (.github/workflows/ci.yml).
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  timeout: 30_000,
  use: {
    channel: 'chrome',
    viewport: { width: 1280, height: 800 },
    locale: 'fr-FR',
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'parcours', testIgnore: 'quality.spec.ts' },
    // À part et sans parallélisme : les mesures de rapidité doivent être fiables.
    { name: 'qualite', testMatch: 'quality.spec.ts', fullyParallel: false },
  ],
})
