// Scans the repo for secrets with gitleaks, in two parts:
// 1. every commit on every branch, so a secret that was ever committed is found, even if it was deleted later;
// 2. the files git sees now, committed or not, so a secret is found before it's committed.
// Git-ignored files, such as .env where your own keys go, are left out of part 2. If .env is ever
// committed, part 1 finds what's in it.
import { spawnSync } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'

const run = (args) => spawnSync('gitleaks', args, { stdio: 'inherit' }).status === 0

if (spawnSync('gitleaks', ['version'], { stdio: 'ignore' }).error) {
  console.error(
    [
      'gitleaks is not installed, so the repo cannot be checked for secrets.',
      'Install it once, then run the check again:',
      '  Mac:     brew install gitleaks',
      '  Windows: winget install -e --id Gitleaks.Gitleaks',
      '  Linux:   see https://github.com/gitleaks/gitleaks#installing',
    ].join('\n'),
  )
  process.exit(1)
}

// --staged: only the changes about to be committed, for the pre-commit hook.
if (process.argv.includes('--staged')) {
  console.log('gitleaks: the staged changes')
  if (!run(['git', '--staged', '--redact', '--no-banner', '.'])) {
    console.error('gitleaks found secrets in the staged changes. Take them out of the commit.')
    process.exit(1)
  }
  process.exit(0)
}

console.log('gitleaks: every commit on every branch')
const history = run(['git', '--redact', '--no-banner', '.'])

console.log('gitleaks: the working tree, leaving out git-ignored files')
const listed = spawnSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], { encoding: 'utf8' })
if (listed.status !== 0) {
  console.error('Could not list the files in the repo with git.')
  process.exit(1)
}
const files = listed.stdout.split('\0').filter((f) => f && existsSync(f))
const copy = mkdtempSync(join(tmpdir(), 'accountable-secrets-'))
let tree = false
try {
  for (const f of files) {
    mkdirSync(join(copy, dirname(f)), { recursive: true })
    cpSync(f, join(copy, f))
  }
  tree = run(['dir', '--redact', '--no-banner', copy])
} finally {
  rmSync(copy, { recursive: true, force: true })
}

if (!history || !tree) {
  console.error('gitleaks found secrets. Paths in the working-tree scan are relative to a temporary copy of the repo.')
  process.exit(1)
}
