// PreToolUse hook: blocks any edit to a .env file, which holds local keys. .env.example stays editable.
import { readFileSync } from 'node:fs'

const isEnvFile = (path) => /(^|[\\/])\.env(\.[^\\/]+)?$/.test(path) && !path.endsWith('.env.example')
const WRITES = /(>|\btee\b|\bsed\s+-i|\bperl\s+-i|\brm\b|\bmv\b|\bcp\b|\btruncate\b|\btouch\b|\bdd\b|\bln\b|\bchmod\b)/

function editsEnv({ tool_name, tool_input }) {
  if (tool_name === 'Bash') {
    const words = tool_input.command.split(/[\s'"`;|&()<>=]+/)
    return words.some(isEnvFile) && WRITES.test(tool_input.command)
  }
  return isEnvFile(tool_input.file_path ?? tool_input.notebook_path ?? '')
}

if (editsEnv(JSON.parse(readFileSync(0, 'utf8')))) {
  console.error('Blocked: .env holds local keys and is edited by hand only. Ask the user to change it.')
  process.exit(2)
}
