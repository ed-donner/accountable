import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { root, startJs, startPython } from './processes.mjs'

const temporary = await mkdtemp(join(tmpdir(), 'accountable-pytest-'))
const suites = [
  ['pytest', () => startPython(['-m', 'pytest', '-p', 'no:cacheprovider', '--basetemp', temporary])],
  ['Vitest', () => startJs('vitest', 'vitest', ['run'], resolve(root, 'frontend'))],
  ['Playwright Test', () => startJs('@playwright/test', 'playwright', ['test', ...process.argv.slice(2)])],
]

let status = 0
try {
  for (const [name, launch] of suites) {
    console.log(`\nRunning ${name}`)
    try {
      const result = await launch().finished
      status ||= result
    } catch (error) {
      console.error(error.message)
      status ||= 1
    }
  }
} finally {
  await rm(temporary, { recursive: true, force: true })
}
process.exitCode = status
