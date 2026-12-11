import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// Unit tests run west of UTC, so date-only strings parsed as UTC would show a day early.
if (process.env.VITEST) process.env.TZ = 'America/Los_Angeles'

const apiPort = process.env.API_PORT ?? '8000'

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: { '/api': `http://localhost:${apiPort}` },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    coverage: {
      include: ['src/**/*.{ts,tsx}'],
      thresholds: { lines: 80 },
    },
  },
})
