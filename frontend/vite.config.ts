import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [react()],
  cacheDir: process.env.ACCOUNTABLE_VITE_CACHE_DIR,
  server: {
    host: '127.0.0.1',
    port: Number(process.env.ACCOUNTABLE_WEB_PORT ?? 5173),
    strictPort: true,
    proxy: {
      '/api': 'http://127.0.0.1:' + (process.env.ACCOUNTABLE_API_PORT ?? '8000'),
    },
  },
})
