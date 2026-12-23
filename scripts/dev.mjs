// Installe ce qui manque, vérifie les ports, puis lance le backend et le frontend.
import { createServer } from 'node:net'
import path from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'
import { ROOT, SetupError, run, setup } from './setup.mjs'

const API_PORT = Number(process.env.ACCOUNTABLE_API_PORT ?? 8000)
const WEB_PORT = Number(process.env.ACCOUNTABLE_WEB_PORT ?? 5173)

async function checkPort(port) {
  await new Promise((resolve, reject) => {
    const server = createServer()
    server.once('error', () =>
      reject(
        new SetupError(
          `Le port ${port} est déjà utilisé.\n` +
            'Accountable tourne peut-être déjà dans un autre terminal. ' +
            "Fermez-le, ou fermez l'application qui utilise ce port, puis relancez la commande.",
        ),
      ),
    )
    server.listen(port, '127.0.0.1', () => server.close(resolve))
  })
}

async function announceWhenReady(state) {
  const url = `http://127.0.0.1:${WEB_PORT}`
  const answers = (address) => fetch(address).then((r) => r.ok, () => false)
  while (!state.stopped) {
    // Le backend d'abord, sans passer par Vite, qui signalerait une erreur tant qu'il démarre.
    if ((await answers(`http://127.0.0.1:${API_PORT}/api/health`)) && (await answers(url))) {
      console.log(`\n  Accountable est prêt : ${url}\n  Pour l'arrêter : Ctrl+C\n`)
      return
    }
    await sleep(200)
  }
}

await run(async () => {
  setup()
  await checkPort(WEB_PORT)
  await checkPort(API_PORT)

  const { concurrently } = await import('concurrently')
  const env = {
    PYTHONUTF8: '1',
    ACCOUNTABLE_API_PORT: String(API_PORT),
    ACCOUNTABLE_WEB_PORT: String(WEB_PORT),
  }
  const { result } = concurrently(
    [
      { name: 'serveur', command: 'uv run --no-sync python -m app.main', cwd: path.join(ROOT, 'backend'), env },
      {
        name: 'interface',
        command: 'node ../node_modules/vite/bin/vite.js --logLevel warn',
        cwd: path.join(ROOT, 'frontend'),
        env,
      },
    ],
    { killOthersOn: ['failure', 'success'], prefixColors: ['cyan', 'green'] },
  )
  const state = { stopped: false }
  void announceWhenReady(state)
  await result.catch(() => {}) // Ctrl+C arrête les deux serveurs : ce n'est pas une erreur.
  state.stopped = true
})
