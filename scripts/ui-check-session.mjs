// Starts the app for the ui-check agent: its own SQLite database, sample data, and a signed-in
// browser session in data/ui-check-session.json. Tokens are signed with the tests' key, so they
// work only against this backend. Stop with Ctrl+C, which deletes the session file again,
// because gitleaks scans git-ignored files too.
import { execFileSync, spawn } from 'node:child_process'
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { TEST_KEY, sessionFor, signedInState } from '../e2e/token.ts'

const API_PORT = '8002'
const WEB_PORT = '5175'
const env = {
  ...process.env,
  DATABASE_URL: 'sqlite:///data/ui-check.db',
  ACCOUNTABLE_TEST_KEY: TEST_KEY,
  SUPABASE_URL: 'http://localhost:54321',
  SUPABASE_PUBLISHABLE_KEY: 'placeholder',
  API_PORT,
}

mkdirSync('data', { recursive: true })
rmSync('data/ui-check.db', { force: true })
execFileSync('uv', ['run', 'python', '-m', 'backend.seed', '--yes'], { env, stdio: 'inherit' })

const state = signedInState(sessionFor(), `http://localhost:${WEB_PORT}`)
writeFileSync('data/ui-check-session.json', JSON.stringify(state, null, 2))

const run = (command, args) => spawn(command, args, { env, stdio: 'inherit' })
const children = [
  run('uv', ['run', 'uvicorn', 'backend.main:app', '--port', API_PORT]),
  run('npm', ['run', 'dev', '-w', 'frontend', '--', '--port', WEB_PORT, '--strictPort', '--bypass-lock']),
]
console.log(`\nui-check app: http://localhost:${WEB_PORT}  session: data/ui-check-session.json\n`)
function stop() {
  children.forEach((child) => child.kill())
  rmSync('data/ui-check-session.json', { force: true })
  process.exit()
}
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, stop)
