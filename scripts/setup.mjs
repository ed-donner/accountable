// Vérifie les prérequis et installe ce qui manque.
// Ce fichier tourne avant toute installation : il n'utilise que les modules fournis par Node.js.
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const MIN_NODE = 24

/** L'erreur attendue par l'utilisateur : un message clair, sans trace technique. */
export class SetupError extends Error {}

/** Affiche les erreurs prévues en français et quitte ; laisse passer les autres. */
export async function run(main) {
  try {
    await main()
  } catch (error) {
    if (!(error instanceof SetupError)) throw error
    console.error(`\n${error.message}\n`)
    process.exit(1)
  }
}

export function checkNode(version = process.versions.node) {
  if (Number(version.split('.')[0]) < MIN_NODE) {
    throw new SetupError(
      `Accountable a besoin de Node.js ${MIN_NODE} ou plus. Votre version est la ${version}.\n` +
        'Installez la version actuelle depuis https://nodejs.org puis relancez la commande.',
    )
  }
}

export function checkUv(env = process.env) {
  if (spawnSync('uv', ['--version'], { stdio: 'ignore', env }).status !== 0) {
    throw new SetupError(
      'Accountable a besoin de uv, qui est introuvable sur cet ordinateur.\n' +
        'Installez-le depuis https://docs.astral.sh/uv/getting-started/installation/\n' +
        'puis ouvrez un nouveau terminal et relancez la commande.',
    )
  }
}

export function checkGitleaks() {
  if (spawnSync('gitleaks', ['version'], { stdio: 'ignore' }).status !== 0) {
    throw new SetupError(
      'Les contrôles ont besoin de gitleaks, qui est introuvable sur cet ordinateur.\n' +
        'Installez-le depuis https://github.com/gitleaks/gitleaks#installing puis relancez la commande.',
    )
  }
}

/** Lance `install` seulement si les fichiers suivis ont changé depuis la dernière installation. */
function installIfChanged({ label, files, folder, install }) {
  const hash = createHash('sha256')
  for (const file of files) hash.update(readFileSync(path.join(ROOT, file)))
  const digest = hash.digest('hex')
  const stamp = path.join(ROOT, folder, '.accountable-install')
  if (existsSync(stamp) && readFileSync(stamp, 'utf8') === digest) return

  console.log(`Installation : ${label}. Une connexion internet est nécessaire.`)
  if (install().status !== 0) {
    throw new SetupError(
      `L'installation a échoué (${label}). Vérifiez votre connexion internet puis relancez la commande.`,
    )
  }
  writeFileSync(stamp, digest)
}

export function setup() {
  checkNode()
  checkUv()
  const options = { cwd: ROOT, stdio: 'inherit' }
  installIfChanged({
    label: 'interface',
    files: ['package.json', 'package-lock.json', 'frontend/package.json'],
    folder: 'node_modules',
    install: () => {
      const args = ['ci', '--no-audit', '--no-fund']
      // npm_execpath évite npm.cmd, que Windows ne sait pas lancer sans shell.
      return process.env.npm_execpath
        ? spawnSync(process.execPath, [process.env.npm_execpath, ...args], options)
        : spawnSync(`npm ${args.join(' ')}`, { ...options, shell: true })
    },
  })
  installIfChanged({
    label: 'serveur',
    files: ['pyproject.toml', 'uv.lock'],
    folder: '.venv',
    install: () => spawnSync('uv', ['sync', '--frozen'], options),
  })
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await run(setup)
