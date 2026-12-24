import { expect, test } from 'vitest'
import type { Deal, Stage } from '../api/client'
import { deal } from '../test/helpers'
import { applyMove, openTotals, relocate, toBoard, totals } from './board'

const DAY = '2026-12-23'
const deals = [
  deal(1, 'new', { position: 0, value_cents: 10_000, probability: 10 }),
  deal(2, 'new', { position: 1, value_cents: 20_000, probability: 15, close_date: '2026-12-01', is_overdue: true }),
  deal(3, 'proposal', { position: 1, value_cents: 30_000, probability: 40 }),
  deal(4, 'proposal', { position: 0, value_cents: 40_000, probability: 40 }),
  deal(5, 'won', { position: 0, value_cents: 50_000, probability: 100, close_date: '2026-11-05' }),
  deal(6, 'lost', { position: 0, value_cents: 60_000, probability: 0, close_date: '2026-11-05' }),
]
const columns = (list: Deal[]) =>
  Object.fromEntries(
    Object.entries(toBoard(list))
      .filter(([, column]) => column.length > 0)
      .map(([stage, column]) => [stage, column.map(({ id }) => id)]),
  )
const move = (id: number, stage: Stage, position: number) => applyMove(deals, { id, stage, position }, DAY)
const find = (list: Deal[], id: number) => list.find((d) => d.id === id)!

test('les cartes suivent leur place', () => {
  expect(columns(deals)).toEqual({ new: [1, 2], proposal: [4, 3], won: [5], lost: [6] })
})

test.each<[number, Stage, number, object]>([
  [1, 'proposal', 0, { new: [2], proposal: [1, 4, 3] }],
  [1, 'proposal', 1, { new: [2], proposal: [4, 1, 3] }],
  [1, 'proposal', 9, { new: [2], proposal: [4, 3, 1] }],
  [1, 'qualified', 0, { new: [2], qualified: [1], proposal: [4, 3] }],
  [1, 'new', 1, { new: [2, 1], proposal: [4, 3] }],
])('déplacer %i vers %s, place %i', (id, stage, position, expected) => {
  const after = move(id, stage, position)
  expect(columns(after)).toEqual({ ...expected, won: [5], lost: [6] })
  for (const column of Object.values(toBoard(after))) {
    expect(column.map((d) => d.position)).toEqual(column.map((_, index) => index))
  }
})

test("changer d'étape applique les mêmes règles que le backend", () => {
  expect(find(move(2, 'negotiation', 0), 2)).toMatchObject({
    stage: 'negotiation',
    probability: 60,
    close_date: '2026-12-01',
    is_overdue: true,
  })
  expect(find(move(2, 'won', 0), 2)).toMatchObject({
    stage: 'won',
    probability: 100,
    close_date: DAY,
    is_overdue: false,
  })
  expect(find(move(5, 'proposal', 0), 5)).toMatchObject({
    stage: 'proposal',
    probability: 40,
    close_date: '2026-11-05',
    is_overdue: true,
  })
})

test('déplacer dans sa colonne ne change que la place', () => {
  expect(find(move(2, 'new', 0), 2)).toEqual({ ...deals[1], position: 0 })
})

test("l'état de départ n'est pas modifié : l'annulation le retrouve", () => {
  const before = structuredClone(deals)
  move(1, 'won', 0)
  relocate(toBoard(deals), { id: 1, stage: 'won', position: 0 })
  expect(deals).toEqual(before)
})

test("l'aperçu change la place sans changer l'affaire", () => {
  const board = relocate(toBoard(deals), { id: 1, stage: 'won', position: 1 })
  expect(board.won).toEqual([deals[4], deals[0]])
  expect(board.new).toEqual([deals[1]])
})

test('totaux par colonne et pour les affaires ouvertes', () => {
  const board = toBoard(deals)
  expect(totals(board.new)).toEqual({ count: 2, value: 30_000, expected: 4_000 })
  expect(totals(board.won)).toEqual({ count: 1, value: 50_000, expected: 50_000 })
  expect(totals(board.lost)).toEqual({ count: 1, value: 60_000, expected: 0 })
  expect(totals(board.qualified)).toEqual({ count: 0, value: 0, expected: 0 })
  expect(openTotals(deals)).toEqual({ count: 4, value: 100_000, expected: 32_000 })
  expect(openTotals(move(4, 'won', 0))).toEqual({ count: 3, value: 60_000, expected: 16_000 })
})

test('arrondi une seule fois, la moitié vers le haut', () => {
  const small = (id: number, value_cents: number, probability: number) => deal(id, 'new', { value_cents, probability })
  expect(totals([small(1, 5, 10)]).expected).toBe(1) // 0,5 centime
  expect(totals([small(1, 4, 10)]).expected).toBe(0)
  expect(totals([small(1, 4, 10), small(2, 4, 10)]).expected).toBe(1) // 0,8 centime au total
  expect(totals([small(1, 99_999_999_999, 100)]).expected).toBe(99_999_999_999)
})
