// Lance tous les tests et échoue si l'un d'eux échoue.
import { report, runEndToEndTests, runTypesAndUnitTests } from './checks.mjs'
import { run, setup } from './setup.mjs'

await run(async () => {
  setup()
  report([...(await runTypesAndUnitTests()), ...(await runEndToEndTests())])
})
