// Claude Code Stop hook: when the agent finishes a turn, run `npm run check:quick`. If it fails,
// block the stop and send the failure back so the agent fixes it. It blocks only once: when the
// agent is already carrying on because of this hook (stop_hook_active), it lets it stop, so it
// can't loop forever.
import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { stripVTControlCharacters } from 'node:util'

const input = JSON.parse(readFileSync(0, 'utf8') || '{}')
if (input.stop_hook_active) process.exit(0)

// Run from the repo root, whatever folder the session is in.
process.chdir(join(dirname(fileURLToPath(import.meta.url)), '..', '..'))

const result = spawnSync('npm run check:quick 2>&1', { shell: true, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })
if (result.status === 0) process.exit(0)

const plain = stripVTControlCharacters(`${result.stdout}\n${result.stderr}`)
// check.mjs starts each step with "━━ <name>: <command>" and ends with a PASS/FAIL summary.
// Send back the summary and the output of each failed step, each cut to its last 80 lines.
const sections = plain.split(/^━━ /m).slice(1)
const last = sections.at(-1) ?? plain
const end = last.match(/^\d+ of \d+ checks failed\.$/m)
const summary = (end ? last.slice(0, end.index + end[0].length) : last).trim()
const failed = [...summary.matchAll(/^FAIL {2}(.+) \([\d.]+s\)$/gm)].map((m) => m[1])
const details = sections
  .filter((s) => failed.some((name) => s.startsWith(`${name}:`)))
  .map((s) => {
    const lines = s.split('\n').filter((l) => l.trim())
    return `━━ ${[lines[0], ...lines.slice(1).slice(-80)].join('\n')}`
  })

console.log(
  JSON.stringify({
    decision: 'block',
    reason: [
      'npm run check:quick failed. Fix what it found, without weakening any check, then finish.',
      ...details,
      `━━ ${summary.trim()}`,
    ].join('\n\n'),
  }),
)
