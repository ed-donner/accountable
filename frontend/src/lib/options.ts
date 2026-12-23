import type { RecordLink } from '../api/client'
import type { Option } from '../components/fields'
import { compare } from './sort'

// Les listes de choix manipulent du texte ; la chaîne vide veut dire « aucun ».
export const toText = (id?: number) => (id === undefined ? '' : String(id))
export const toId = (text: string) => (text === '' ? null : Number(text))

/**
 * Les choix d'une liste, par ordre alphabétique. Le lien actuel y figure toujours,
 * même si la liste n'est pas encore chargée.
 */
export function recordOptions(records: RecordLink[] = [], current?: RecordLink | null): Option[] {
  const all = !current || records.some(({ id }) => id === current.id) ? records : [...records, current]
  return all
    .toSorted((a, b) => compare(a.name, b.name))
    .map(({ id, name }) => ({ value: String(id), label: name }))
}
