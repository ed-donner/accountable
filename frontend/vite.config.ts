import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// Unit tests run west of UTC, so date-only strings parsed as UTC would show a day early.
if (process.env.VITEST) process.env.TZ = 'America/Los_Angeles'

const apiPort = process.env.API_PORT ?? '8000'

export default defineConfig({
  plugins: [react()],
  envDir: '..',
  envPrefix: ['SUPABASE_URL', 'SUPABASE_PUBLISHABLE_KEY'],
  server: {
    proxy: { '/api': `http://localhost:${apiPort}` },
  },
  test: {
    environment: 'jsdom',
    env: { SUPABASE_URL: 'http://localhost:54321', SUPABASE_PUBLISHABLE_KEY: 'test-publishable-key' },
    setupFiles: ['./src/test/setup.ts'],
    coverage: {
      include: ['src/**/*.{ts,tsx}'],
      thresholds: { lines: 80 },
    },
  },
})
