// Corrige le formatage du frontend et du backend.
import { spawnSync } from 'node:child_process'
import path from 'node:path'
import { ROOT, SetupError, run, setup } from './setup.mjs'

const prettier = path.join(ROOT, 'node_modules/prettier/bin/prettier.cjs')

function format(command, args, cwd = ROOT) {
  const { status } = spawnSync(command, args, { cwd, stdio: 'inherit' })
  if (status !== 0) throw new SetupError('Le formatage a échoué.')
}

await run(async () => {
  setup()
  format(process.execPath, [prettier, '--write', '--log-level', 'warn', '.'], path.join(ROOT, 'frontend'))
  format('uv', ['run', '--no-sync', 'ruff', 'format'])
})
