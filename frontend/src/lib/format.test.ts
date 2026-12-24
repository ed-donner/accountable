import { expect, test } from 'vitest'
import {
  currentMinute,
  formatDate,
  formatDay,
  formatEuros,
  formatLongMonth,
  formatMonth,
  formatPercent,
  formatTime,
  formatTotal,
  formatValueInput,
  plural,
  today,
} from './format'

/** Compare sans tenir compte du type d'espace. */
const spaces = (text: string) => text.replace(/\s/g, ' ')

test.each([
  [123456, '1 234,56 €'],
  [0, '0,00 €'],
  [5, '0,05 €'],
  [99_999_999_999, '999 999 999,99 €'],
])('%i centimes', (cents, expected) => {
  expect(spaces(formatEuros(cents))).toBe(expected)
  expect(spaces(formatValueInput(cents))).toBe(expected.replace(' €', ''))
})

test('totaux sans centimes', () => {
  expect(spaces(formatTotal(15_410_000))).toBe('154 100 €')
  expect(spaces(formatTotal(123_456))).toBe('1 235 €')
})

test('uniquement des espaces insécables présentes dans JetBrains Mono', () => {
  expect(formatEuros(123456)).toBe('1\u00a0234,56\u00a0€')
  expect(formatPercent(40)).toBe('40\u00a0%')
})

test('dates et heures', () => {
  expect(formatDate('2026-12-22')).toBe('22/12/2026')
  expect(formatDate('2026-12-22T14:30:00')).toBe('22/12/2026')
  expect(formatTime('2026-12-22T14:30:00')).toBe('14:30')
  expect(formatMonth('2026-12')).toBe('déc.')
  expect(formatLongMonth('2027-01')).toBe('janvier 2027')
  expect(formatDay(new Date(2026, 11, 23))).toBe('23 décembre')
  expect(formatDay(new Date(2026, 11, 1))).toBe('1er décembre')
})

test("date et heure de l'ordinateur, sans décalage horaire", () => {
  expect(today(new Date(2026, 0, 5, 0, 5))).toBe('2026-01-05')
  expect(currentMinute(new Date(2026, 0, 5, 23, 59, 58))).toBe('2026-01-05T23:59')
})

test('pluriel', () => {
  expect([0, 1, 2].map((n) => plural(n, 'résultat'))).toEqual(['0 résultat', '1 résultat', '2 résultats'])
})
