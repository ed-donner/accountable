import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

// The backend port can be changed so the end-to-end tests run beside a dev server.
const apiPort = process.env.API_PORT ?? '8000'

export default defineConfig({
  plugins: [react()],
  server: {
    host: '127.0.0.1',
    port: Number(process.env.WEB_PORT ?? 5173),
    strictPort: true,
    proxy: { '/api': `http://127.0.0.1:${apiPort}` },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    css: false,
    include: ['src/**/*.test.{ts,tsx}'],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{ts,tsx}'],
      // The entry point only mounts the app; the test helpers and type declarations aren't app code.
      exclude: ['src/main.tsx', 'src/test/**', 'src/**/*.test.{ts,tsx}', 'src/api/types.ts'],
      reporter: ['text-summary', ['text', { skipFull: true }]],
      thresholds: { statements: 80, branches: 80, functions: 80, lines: 80 },
    },
  },
})
