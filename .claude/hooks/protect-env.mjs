// Hook PreToolUse : refuse toute modification du fichier .env.
// Pour les commandes shell, c'est un filtre sur le texte : il arrête les écritures directes, pas une commande déguisée.
import { realpathSync } from 'node:fs'
import path from 'node:path'
import { json } from 'node:stream/consumers'

const ENV_FILE = String.raw`(?<![\w.-])\.env(?![\w.-])`
const WRITERS =
  'tee|sed|perl|python[\\d.]*|ruby|node|cp|mv|rm|unlink|shred|truncate|dd|touch|ln|install|rsync|chmod|chown|curl|wget|vim?|nano'
const SAME_COMMAND = String.raw`[^|;&\n]*`

const REDIRECTION = new RegExp(String.raw`>[|&]?\s*[^\s|;&<>]*${ENV_FILE}`, 'i')
const WRITING_COMMAND = new RegExp(String.raw`(?<![\w.-])(?:${WRITERS})\s${SAME_COMMAND}${ENV_FILE}`, 'i')
const GIT_RESTORE = new RegExp(String.raw`\bgit\s+(?:checkout|restore|rm|mv)\s${SAME_COMMAND}${ENV_FILE}`, 'i')

function followLinks(file) {
  try {
    return realpathSync(file)
  } catch {
    return file // Le fichier n'existe pas encore.
  }
}

const isEnvFile = (file) => [file, followLinks(file)].some((name) => path.basename(name).toLowerCase() === '.env')
const writesEnvFile = (command) => [REDIRECTION, WRITING_COMMAND, GIT_RESTORE].some((pattern) => pattern.test(command))

const { tool_input: input } = await json(process.stdin)
const file = input.file_path ?? input.notebook_path

if ((file && isEnvFile(file)) || (input.command && writesEnvFile(input.command))) {
  console.error(
    "Modification refusée : .env contient les secrets de l'utilisateur. " +
      "Ne contournez pas ce blocage : dites à l'utilisateur quoi y changer, pour qu'il le fasse lui-même.",
  )
  process.exit(2)
}
