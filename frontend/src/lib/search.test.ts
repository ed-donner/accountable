import { expect, test } from 'vitest'
import { matches } from './search'

const fields = ['Hélène Ferrand', '', null, undefined, 'Cabinet du Cœur', 'h.ferrand@cabinet.example']

test.each([
  ['', true],
  ['   ', true],
  ['HÉLÈNE', true],
  ['helene', true],
  ['cabinet', true],
  ['coeur', true],
  ['ferrand hel', true],
  ['cabinet.ex', true],
  ['ferrandx', false],
  ['helene martin', false],
])('« %s » → %s', (query, expected) => {
  expect(matches(query, fields)).toBe(expected)
})

test('une recherche accentuée trouve un texte sans accent', () => {
  expect(matches('hélène', ['Helene'])).toBe(true)
})
