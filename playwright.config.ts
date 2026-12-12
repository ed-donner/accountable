import { defineConfig } from '@playwright/test'

const env = { ACCOUNTABLE_DB: 'data/e2e.db', API_PORT: '8001' }

export default defineConfig({
  testDir: 'e2e',
  workers: 1,
  fullyParallel: false,
  retries: 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    channel: 'chrome',
    baseURL: 'http://localhost:5174',
    viewport: { width: 1440, height: 900 },
    trace: 'retain-on-failure',
  },
  webServer: [
    {
      command: 'uv run python -m backend.seed && uv run uvicorn backend.main:app --port 8001',
      url: 'http://localhost:8001/api/health',
      env,
      reuseExistingServer: false,
    },
    {
      command: 'npm run dev -w frontend -- --port 5174 --strictPort --bypass-lock',
      url: 'http://localhost:5174',
      env,
      reuseExistingServer: false,
    },
  ],
})
