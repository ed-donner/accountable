// Claude Code PreToolUse hook: the agent may not change .env, where your own keys go.
// Blocks Write, Edit, MultiEdit and NotebookEdit on .env or .env.* (but not .env.example, which
// holds no secrets), and shell commands that write to one: redirects, tee, sed -i, cp, mv, rm…
// Reading .env isn't blocked here. A program the agent writes and then runs could still change
// .env; this hook catches the direct ways.
import { readFileSync } from 'node:fs'
import { basename } from 'node:path'

const input = JSON.parse(readFileSync(0, 'utf8') || '{}')
const tool = input.tool_name ?? ''
const args = input.tool_input ?? {}

const isEnvFile = (path) => {
  const name = basename(String(path))
  return (name === '.env' || name.startsWith('.env.')) && name !== '.env.example'
}

// A .env path in a shell command: ".env" or ".env.something", but not ".env.example" or ".envrc".
const ENV_IN_COMMAND = /(^|[\s'"=/<>])\.env(?!\.example\b)(\.[\w.-]+)?(?=$|[\s'";|&)<>])/
// Ways a shell command can write to, move or delete a file.
const WRITES =
  /(>|\btee\b|\bsed\b[^|;&]*\s-[a-zA-Z]*i|\bperl\b[^|;&]*\s-[a-zA-Z]*i|\b(cp|mv|rm|truncate|touch|dd|ln|install|chmod)\b)/

function blocked() {
  if (['Write', 'Edit', 'MultiEdit', 'NotebookEdit'].includes(tool))
    return isEnvFile(args.file_path ?? args.notebook_path ?? '')
  if (tool === 'Bash') {
    const command = String(args.command ?? '')
    return ENV_IN_COMMAND.test(command) && WRITES.test(command)
  }
  return false
}

if (blocked()) {
  console.log(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: 'PreToolUse',
        permissionDecision: 'deny',
        permissionDecisionReason:
          '.env holds your own keys and only you may change it. Ask the user to make the change instead.',
      },
    }),
  )
}
