import { startPython } from './processes.mjs'

process.exitCode = await startPython(['-m', 'backend.seed']).finished
