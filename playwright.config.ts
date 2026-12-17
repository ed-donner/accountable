import { defineConfig } from '@playwright/test'
import { TEST_KEY, signedInState } from './e2e/token'

const env = {
  DATABASE_URL: 'sqlite:///data/e2e.db',
  ACCOUNTABLE_TEST_KEY: TEST_KEY,
  SUPABASE_URL: 'http://localhost:54321',
  SUPABASE_PUBLISHABLE_KEY: 'placeholder',
  API_PORT: '8001',
}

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
    storageState: signedInState(),
  },
  webServer: [
    {
      command:
        "node -e \"require('fs').rmSync('data/e2e.db', { force: true })\" && uv run python -m backend.seed --yes && uv run uvicorn backend.main:app --port 8001",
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
