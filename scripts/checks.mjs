// Les contrôles du dépôt et de quoi les lancer, pour « npm test » et « npm run check ».
import { spawn } from 'node:child_process'
import path from 'node:path'
import { ROOT } from './setup.mjs'

const node = process.execPath
const bin = (file) => path.join(ROOT, 'node_modules', file)
const uv = (...args) => ['uv', ['run', '--no-sync', ...args]]
const inFrontend = { cwd: path.join(ROOT, 'frontend') }

const TYPES = [
  ["Types de l'API", node, ['scripts/api-types.mjs', '--check']],
  ['TypeScript, interface', node, [bin('typescript/bin/tsc'), '--noEmit'], inFrontend],
  ['TypeScript, bout en bout', node, [bin('typescript/bin/tsc'), '--noEmit', '-p', 'e2e']],
]

const UNIT_TESTS = [
  ['pytest et couverture', ...uv('pytest', '-q', '--cov')],
  ['Vitest et couverture', node, [bin('vitest/vitest.mjs'), 'run', '--coverage'], inFrontend],
]

const STATIC = [
  ['Prettier', node, [bin('prettier/bin/prettier.cjs'), '--check', '.'], inFrontend],
  ['ESLint', node, [bin('eslint/bin/eslint.js'), '--max-warnings', '0', '.'], inFrontend],
  ['ruff format', ...uv('ruff', 'format', '--check')],
  ['ruff check', ...uv('ruff', 'check')],
  ['ty', ...uv('ty', 'check')],
  ['gitleaks, historique', 'gitleaks', ['git', '--redact', '--no-banner', '--verbose', '.']],
  [
    'gitleaks, fichiers',
    'gitleaks',
    ['dir', '--redact', '--no-banner', '--verbose', '--config', 'gitleaks.worktree.toml', '.'],
  ],
]

/** Lance un contrôle et montre sa sortie d'un bloc, pour ne pas mélanger ceux qui tournent ensemble. */
function check(name, command, args, { cwd = ROOT, live = false, env = {} } = {}) {
  return new Promise((resolve) => {
    const child = spawn(command, args, {
      cwd,
      env: { ...process.env, PYTHONUTF8: '1', ...env },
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

const checkTogether = (checks) => Promise.all(checks.map((args) => check(...args)))

export const runStaticChecks = () => checkTogether(STATIC)

/** Les tests unitaires passent après les types : ensemble, ils surchargent l'ordinateur et dépassent leurs délais. */
export const runTypesAndUnitTests = async () => [...(await checkTogether(TYPES)), ...(await checkTogether(UNIT_TESTS))]

/** Les mesures de rapidité se font seules, pour ne pas être faussées par les autres tests. */
export async function runEndToEndTests() {
  const playwright = (name, project) =>
    check(name, node, [bin('@playwright/test/cli.js'), 'test', `--project=${project}`], {
      live: true,
      // Un dossier chacun : sinon, le second rapport HTML, écrit en CI, effacerait le premier.
      env: { PLAYWRIGHT_HTML_OUTPUT_DIR: path.join(ROOT, 'playwright-report', project) },
    })
  return [await playwright('Playwright, parcours', 'parcours'), await playwright('Playwright, qualité', 'qualite')]
}

/** Affiche le bilan et termine en erreur si un contrôle a échoué. */
export function report(results) {
  console.log('\nRésultat')
  for (const { name, ok } of results) console.log(`  ${ok ? 'réussi' : 'ÉCHEC '}  ${name}`)
  if (results.some(({ ok }) => !ok)) process.exit(1)
}
