import { describe, expect, test } from 'vitest'
import type { Deal } from '../api/types'
import type { Stage } from '../lib/stages'
import { boardDeals, boardTotals, buildBoard, columnTotals, moveCard } from './boardMath'

const TODAY = '2026-12-09'
const PROB: Record<Stage, number> = { new: 10, qualified: 25, proposal: 50, negotiation: 75, won: 100, lost: 0 }

function deal(id: number, stage: Stage, position: number, value = 1000): Deal {
  return {
    id,
    name: `D${id}`,
    organization_id: 1,
    organization_name: 'Acme',
    contact_id: null,
    contact_name: null,
    stage,
    value,
    probability: PROB[stage],
    expected_revenue: (value * PROB[stage]) / 100,
    close_date: '2026-12-01',
    position,
    late: stage !== 'won' && stage !== 'lost',
    days_late: 8,
    created_at: '2026-11-01T09:00:00',
    added_by: 'Dana Lee',
    changed_by: 'Dana Lee',
  }
}

const board = () =>
  buildBoard([
    deal(1, 'qualified', 0, 1000),
    deal(2, 'qualified', 1, 2000),
    deal(3, 'qualified', 2, 4000),
    deal(4, 'proposal', 0, 8000),
    deal(5, 'proposal', 1, 16000),
  ])
const ids = (b: ReturnType<typeof board>, stage: Stage) => b[stage].map((d) => d.id)

describe('moveCard', () => {
  test('to another column at an index, taking the stage probability', () => {
    const b = moveCard(board(), 2, 'proposal', 1, TODAY)
    expect(ids(b, 'qualified')).toEqual([1, 3])
    expect(ids(b, 'proposal')).toEqual([4, 2, 5])
    expect(b.proposal[1]).toMatchObject({ stage: 'proposal', probability: 50, expected_revenue: 1000 })
  })
  test('to the end of another column', () => {
    expect(ids(moveCard(board(), 1, 'proposal', 99, TODAY), 'proposal')).toEqual([4, 5, 1])
  })
  test('within a column, down and up', () => {
    expect(ids(moveCard(board(), 1, 'qualified', 2, TODAY), 'qualified')).toEqual([2, 3, 1])
    expect(ids(moveCard(board(), 3, 'qualified', 0, TODAY), 'qualified')).toEqual([3, 1, 2])
  })
  test('into an empty column', () => {
    const b = moveCard(board(), 4, 'negotiation', 0, TODAY)
    expect(ids(b, 'negotiation')).toEqual([4])
    expect(b.negotiation[0].probability).toBe(75)
  })
  test('to Won closes today and is no longer late', () => {
    const won = moveCard(board(), 1, 'won', 0, TODAY).won[0]
    expect(won).toMatchObject({ close_date: TODAY, late: false, probability: 100 })
  })
  test('positions are renumbered from 0', () => {
    const deals = boardDeals(moveCard(board(), 1, 'proposal', 1, TODAY))
    expect(deals.filter((d) => d.stage === 'proposal').map((d) => [d.id, d.position])).toEqual([
      [4, 0],
      [1, 1],
      [5, 2],
    ])
  })
})

describe('totals', () => {
  test('column totals after a move', () => {
    const b = moveCard(board(), 3, 'proposal', 0, TODAY)
    expect(columnTotals(b.qualified)).toEqual({ count: 2, value: 3000, expected: 750 })
    expect(columnTotals(b.proposal)).toEqual({ count: 3, value: 28000, expected: 14000 })
  })
  test('board totals count only open deals', () => {
    const b = moveCard(moveCard(board(), 4, 'won', 0, TODAY), 5, 'lost', 0, TODAY)
    expect(boardTotals(b)).toEqual({ count: 3, value: 7000, expected: 1750 })
  })
  test('Won expected revenue equals its value, and Lost is $0', () => {
    const b = moveCard(moveCard(board(), 4, 'won', 0, TODAY), 5, 'lost', 0, TODAY)
    expect(columnTotals(b.won).expected).toBe(8000)
    expect(columnTotals(b.lost).expected).toBe(0)
  })
})
