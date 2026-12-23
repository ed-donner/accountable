// Génère les types du frontend à partir du schéma OpenAPI du backend.
// Avec --check, n'écrit rien et échoue si les types ne sont plus à jour.
import { spawnSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { ROOT, SetupError, run } from './setup.mjs'

const TARGET = path.join(ROOT, 'frontend/src/api/schema.d.ts')

await run(async () => {
  const { default: openapiTS, astToString } = await import('openapi-typescript')
  const schema = spawnSync('uv', ['run', '--no-sync', 'python', '-m', 'app.export_schema'], {
    cwd: path.join(ROOT, 'backend'),
    encoding: 'utf8',
    env: { ...process.env, PYTHONUTF8: '1' },
    stdio: ['ignore', 'pipe', 'inherit'],
  })
  if (schema.status !== 0) throw new SetupError("Le schéma de l'API n'a pas pu être généré.")

  const ast = await openapiTS(JSON.parse(schema.stdout), { defaultNonNullable: false })
  const types = `// Généré par « npm run api-types » à partir du backend. Ne pas modifier à la main.\n\n${astToString(ast)}`

  if (!process.argv.includes('--check')) {
    writeFileSync(TARGET, types)
    console.log('Types du frontend générés.')
    return
  }
  let current = ''
  try {
    current = readFileSync(TARGET, 'utf8').replaceAll('\r\n', '\n')
  } catch {
    // Fichier absent : traité comme périmé.
  }
  if (current !== types) {
    throw new SetupError("Les types du frontend ne correspondent plus à l'API. Lancez : npm run api-types")
  }
  console.log("Les types du frontend correspondent à l'API.")
})
