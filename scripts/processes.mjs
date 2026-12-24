import { spawn } from 'node:child_process'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

export const root = fileURLToPath(new URL('../', import.meta.url))
const require = createRequire(import.meta.url)
const environment = resolve(root, process.env.UV_PROJECT_ENVIRONMENT ?? '.venv')
const python = resolve(environment, process.platform === 'win32' ? 'Scripts/python.exe' : 'bin/python')

export function start(command, args, cwd = root, env = process.env, stdio = 'inherit') {
  const child = spawn(command, args, { cwd, env, stdio, windowsHide: true })
  const finished = new Promise((done) => {
    child.once('error', (error) => {
      console.error(error.message)
      done(1)
    })
    child.once('exit', (code) => done(code ?? 1))
  })
  return { child, finished }
}

export function startPython(args, env, stdio) {
  return start(python, args, root, env, stdio)
}

export function startApi(env = process.env, stdio) {
  return startPython([
    '-m', 'uvicorn', 'backend.app:app', '--host', '127.0.0.1',
    '--port', env.ACCOUNTABLE_API_PORT ?? '8000',
  ], env, stdio)
}

export function startJs(packageName, bin, args, cwd = root, env, stdio) {
  const manifest = require.resolve(packageName + '/package.json')
  const entry = require(manifest).bin
  return start(process.execPath, [resolve(manifest, '..', typeof entry === 'string' ? entry : entry[bin]), ...args], cwd, env, stdio)
}

export function startWeb(env, stdio) {
  return startJs('vite', 'vite', [], resolve(root, 'frontend'), env, stdio)
}
