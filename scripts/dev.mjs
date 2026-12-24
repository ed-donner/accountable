import { startApi, startWeb } from './processes.mjs'

const services = []
let stopping = false

function stop() {
  stopping = true
  for (const service of services) service.child.kill()
}

process.on('SIGINT', stop)
process.on('SIGTERM', stop)

try {
  services.push(startWeb(), startApi())
  const firstExit = await Promise.race(services.map((service) => service.finished))
  if (!stopping) {
    process.exitCode = firstExit || 1
    stop()
  }
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
  stop()
}
await Promise.all(services.map((service) => service.finished))
