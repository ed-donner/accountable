import { expect, test } from 'vitest'
import { recordOptions, toId, toText } from './options'

const labels = (...args: Parameters<typeof recordOptions>) => recordOptions(...args).map(({ label }) => label)
const records = [
  { id: 1, name: 'Zénith' },
  { id: 2, name: 'Écluse' },
  { id: 3, name: 'atelier' },
]

test('les choix sont par ordre alphabétique, sans tenir compte des accents ni des majuscules', () => {
  expect(labels(records)).toEqual(['atelier', 'Écluse', 'Zénith'])
})

test('le lien actuel figure toujours dans la liste, une seule fois', () => {
  expect(labels(undefined, { id: 9, name: 'Novalys' })).toEqual(['Novalys'])
  expect(labels(records, { id: 9, name: 'Novalys' })).toEqual(['atelier', 'Écluse', 'Novalys', 'Zénith'])
  expect(labels(records, { id: 2, name: 'Écluse' })).toEqual(['atelier', 'Écluse', 'Zénith'])
})

test('un choix vide veut dire « aucun lien »', () => {
  expect(toText(undefined)).toBe('')
  expect(toId('')).toBeNull()
  expect(toId(toText(12))).toBe(12)
})
