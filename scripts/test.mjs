// Lance tous les contrôles et échoue si l'un d'eux échoue.
import { spawn } from 'node:child_process'
import path from 'node:path'
import { ROOT, run, setup } from './setup.mjs'

const node = process.execPath
const bin = (file) => path.join(ROOT, 'node_modules', file)
const frontend = path.join(ROOT, 'frontend')

/** Lance un contrôle et montre sa sortie d'un bloc, pour ne pas mélanger ceux qui tournent ensemble. */
function check(name, command, args, { cwd = ROOT, live = false } = {}) {
  return new Promise((resolve) => {
    const child = spawn(command, args, {
      cwd,
      env: { ...process.env, PYTHONUTF8: '1' },
      stdio: live ? 'inherit' : ['ignore', 'pipe', 'pipe'],
    })
    const output = []
    child.stdout?.on('data', (chunk) => output.push(chunk))
    child.stderr?.on('data', (chunk) => output.push(chunk))
    child.on('error', (error) => output.push(Buffer.from(String(error))))
    child.on('close', (code) => {
      if (!live) console.log(`\n--- ${name}\n${Buffer.concat(output).toString().trimEnd()}`)
      resolve({ name, ok: code === 0 })
    })
  })
}

await run(async () => {
  setup()
  const results = await Promise.all([
    check("Types de l'API", node, ['scripts/api-types.mjs', '--check']),
    check('TypeScript, interface', node, [bin('typescript/bin/tsc'), '--noEmit'], { cwd: frontend }),
    check('TypeScript, bout en bout', node, [bin('typescript/bin/tsc'), '--noEmit', '-p', 'e2e']),
    check('pytest', 'uv', ['run', '--no-sync', 'pytest', '-q']),
    check('Vitest', node, [bin('vitest/vitest.mjs'), 'run'], { cwd: frontend }),
  ])
  // Les mesures de rapidité se font seules, pour ne pas être faussées par les autres tests.
  const playwright = [bin('@playwright/test/cli.js'), 'test']
  results.push(await check('Playwright, parcours', node, [...playwright, '--project=parcours'], { live: true }))
  results.push(await check('Playwright, qualité', node, [...playwright, '--project=qualite'], { live: true }))

  console.log('\nRésultat')
  for (const { name, ok } of results) console.log(`  ${ok ? 'réussi' : 'ÉCHEC '}  ${name}`)
  if (results.some(({ ok }) => !ok)) process.exit(1)
})
