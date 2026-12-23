import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

const apiPort = process.env.ACCOUNTABLE_API_PORT ?? '8000'
const webPort = Number(process.env.ACCOUNTABLE_WEB_PORT ?? 5173)

export default defineConfig({
  plugins: [react()],
  // Chaque serveur de test a son propre cache : Vite refuse deux serveurs identiques sur le même.
  cacheDir: process.env.ACCOUNTABLE_VITE_CACHE ?? '../node_modules/.vite',
  build: {
    // Les tests de bout en bout ont leur propre dossier, pour ne pas gêner l'application ouverte.
    outDir: process.env.ACCOUNTABLE_DIST ?? 'dist',
    emptyOutDir: true,
    // Tout tient dans un fichier, servi par cet ordinateur : sa taille ne ralentit pas l'affichage.
    chunkSizeWarningLimit: 2000,
  },
  // `vite preview` sert la version compilée. L'hôte et le relais de /api sont ceux de `server`.
  preview: { port: webPort },
  server: {
    host: '127.0.0.1',
    port: webPort,
    strictPort: true,
    proxy: { '/api': `http://127.0.0.1:${apiPort}` },
    // Prépare les modules dès le démarrage, pour que le premier écran soit rapide.
    // Vite suit les imports à partir de ce fichier.
    warmup: { clientFiles: ['./src/main.tsx'] },
  },
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}'],
    setupFiles: ['./src/test/setup.ts'],
    restoreMocks: true,
  },
})
