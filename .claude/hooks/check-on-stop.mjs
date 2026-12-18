// Stop hook: runs `npm run check:quick` when Claude finishes a turn and sends a failure back to fix.
// It blocks only once: when Claude is already continuing because of this hook, it lets Claude stop.
import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'

const input = JSON.parse(readFileSync(0, 'utf8'))
if (input.stop_hook_active) process.exit(0)

const check = spawnSync('npm run check:quick', {
  cwd: process.env.CLAUDE_PROJECT_DIR,
  shell: true,
  encoding: 'utf8',
  env: { ...process.env, NO_COLOR: '1', FORCE_COLOR: '0' },
})
if (check.status === 0) process.exit(0)

// The checks stop at the first failure, so the end of the output holds it.
const tail = `${check.stdout}${check.stderr}`.trim().split('\n').slice(-60).join('\n')
console.error(`npm run check:quick failed. Fix what it found:\n\n${tail}`)
process.exit(2)
