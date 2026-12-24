// Hook Stop : lance « npm run check:quick » à la fin de chaque tour et renvoie les échecs à l'agent.
// Il ne bloque qu'une fois : au second arrêt, un échec restant est seulement signalé à l'utilisateur.
import { spawnSync } from 'node:child_process'
import { json } from 'node:stream/consumers'

// Claude Code ne montre à l'agent que le début d'un message de plus de 10 000 caractères.
const MAX_OUTPUT = 9000

/** Garde la sortie des seuls contrôles en échec, d'après le bilan de scripts/checks.mjs. */
function failuresOnly(output) {
  const results = [...output.matchAll(/^ {2}(réussi|ÉCHEC) +(.+)$/gm)].map(([, status, name]) => ({ status, name }))
  const failed = results.filter(({ status }) => status === 'ÉCHEC')
  if (failed.length === 0) return output.slice(-MAX_OUTPUT)

  const headings = [...results.map(({ name }) => `\n--- ${name}\n`), '\nRésultat\n']
  const starts = headings.map((heading) => output.indexOf(heading)).sort((a, b) => a - b)
  return failed
    .map(({ name }) => {
      const start = output.indexOf(`\n--- ${name}\n`)
      const section = output.slice(
        start,
        starts.find((other) => other > start),
      )
      const heading = `--- ${name}\n`
      return heading + section.slice(heading.length + 1).slice(-Math.floor(MAX_OUTPUT / failed.length) + heading.length)
    })
    .join('\n')
}

const { stop_hook_active: alreadyBlocked } = await json(process.stdin)
const { status, stdout, stderr } = spawnSync('npm run check:quick', {
  cwd: process.env.CLAUDE_PROJECT_DIR,
  shell: true, // Sous Windows, npm est un fichier .cmd.
  encoding: 'utf8',
  env: { ...process.env, NO_COLOR: '1' },
  maxBuffer: Infinity,
})

if (status !== 0 && alreadyBlocked) {
  console.log(JSON.stringify({ systemMessage: 'npm run check:quick échoue encore. Lancez-le pour voir le détail.' }))
} else if (status !== 0) {
  const reason = `npm run check:quick échoue. Corrigez la cause, sans affaiblir de règle :\n${failuresOnly(`${stdout}\n${stderr}`)}`
  console.log(JSON.stringify({ decision: 'block', reason }))
}
