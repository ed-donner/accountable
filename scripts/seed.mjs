// Remet les données d'exemple. Demande confirmation, sauf avec --yes.
import { spawnSync } from 'node:child_process'
import path from 'node:path'
import { ROOT, run, setup } from './setup.mjs'

await run(() => {
  setup()
  const { status } = spawnSync(
    'uv',
    ['run', '--no-sync', 'python', '-m', 'app.seed', ...process.argv.slice(2)],
    { cwd: path.join(ROOT, 'backend'), stdio: 'inherit', env: { ...process.env, PYTHONUTF8: '1' } },
  )
  process.exitCode = status ?? 1
})
