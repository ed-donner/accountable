// Lance tous les contrôles et échoue si l'un d'eux échoue. Avec --quick, sans les tests de bout en bout.
import { report, runEndToEndTests, runStaticChecks, runTypesAndUnitTests } from './checks.mjs'
import { checkGitleaks, run, setup } from './setup.mjs'

await run(async () => {
  checkGitleaks()
  setup()
  const results = [...(await runStaticChecks()), ...(await runTypesAndUnitTests())]
  if (!process.argv.includes('--quick')) results.push(...(await runEndToEndTests()))
  report(results)
})
