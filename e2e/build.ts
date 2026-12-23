import { execFileSync } from 'node:child_process'
import path from 'node:path'
import { DIST } from './server.ts'

const ROOT = path.resolve(import.meta.dirname, '..')

/** Compile l'interface une fois avant les tests, comme `npm run dev`. Un échec arrête tout. */
export default function build() {
  execFileSync(process.execPath, [path.join(ROOT, 'node_modules/vite/bin/vite.js'), 'build', '--logLevel', 'warn'], {
    cwd: path.join(ROOT, 'frontend'),
    env: { ...process.env, ACCOUNTABLE_DIST: DIST, ACCOUNTABLE_VITE_CACHE: path.join(ROOT, 'node_modules/.vite-e2e-build') },
    stdio: 'inherit',
  })
}
