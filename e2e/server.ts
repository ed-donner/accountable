import { type ChildProcess, execFile, spawn } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const BACKEND = path.join(ROOT, 'backend')
/** L'interface compilée pour les tests par `build.ts`, à part de celle de `npm run dev`. */
export const DIST = path.join(ROOT, 'node_modules', '.accountable-e2e-dist')
const USER_DATABASE = path.join(ROOT, 'data', 'accountable.db')
// Python est lancé directement, sans uv, pour pouvoir l'arrêter de la même façon sur tous les systèmes.
const PYTHON = path.join(ROOT, '.venv', process.platform === 'win32' ? 'Scripts/python.exe' : 'bin/python')

/** L'application complète, avec des ports et une base réservés à un processus de test. */
export class TestServer {
  readonly url: string
  private readonly apiUrl: string
  private readonly folder = mkdtempSync(path.join(tmpdir(), 'accountable-e2e-'))
  private readonly env: NodeJS.ProcessEnv
  private backend?: ChildProcess
  private frontend?: ChildProcess

  constructor(index: number) {
    const database = path.join(this.folder, 'test.db')
    if (path.resolve(database) === USER_DATABASE) {
      throw new Error('Les tests refusent de toucher à data/accountable.db.')
    }
    this.url = `http://127.0.0.1:${5300 + index}`
    this.apiUrl = `http://127.0.0.1:${8300 + index}`
    this.env = {
      ...process.env,
      PYTHONUTF8: '1',
      ACCOUNTABLE_DB: database,
      ACCOUNTABLE_API_PORT: String(8300 + index),
      ACCOUNTABLE_WEB_PORT: String(5300 + index),
      ACCOUNTABLE_DIST: DIST,
      ACCOUNTABLE_VITE_CACHE: path.join(ROOT, 'node_modules', `.vite-e2e-${index}`),
    }
  }

  async start() {
    this.frontend = spawn(
      process.execPath,
      [path.join(ROOT, 'node_modules/vite/bin/vite.js'), 'preview', '--logLevel', 'silent'],
      { cwd: path.join(ROOT, 'frontend'), env: this.env, stdio: 'inherit' },
    )
    await Promise.all([this.startBackend(), waitFor(this.url)])
  }

  async startBackend() {
    this.backend = spawn(PYTHON, ['-m', 'app.main'], { cwd: BACKEND, env: this.env, stdio: 'inherit' })
    await waitFor(`${this.apiUrl}/api/health`)
  }

  async stopBackend() {
    await stop(this.backend)
  }

  async restartBackend() {
    await this.stopBackend()
    await this.startBackend()
  }

  /** Remet les données d'exemple, comme `npm run seed -- --yes`. */
  async seed() {
    await promisify(execFile)(PYTHON, ['-m', 'app.seed', '--yes'], { cwd: BACKEND, env: this.env })
  }

  async stop() {
    await Promise.all([stop(this.backend), stop(this.frontend)])
    rmSync(this.folder, { recursive: true, force: true })
  }
}

async function stop(child?: ChildProcess) {
  if (!child || child.exitCode !== null || child.signalCode !== null) return
  const closed = new Promise((resolve) => child.once('exit', resolve))
  child.kill()
  await closed
}

async function waitFor(url: string) {
  for (let attempt = 0; attempt < 200; attempt++) {
    if (await fetch(url).then((r) => r.ok, () => false)) return
    await sleep(100)
  }
  throw new Error(`Le serveur ne répond pas : ${url}`)
}
