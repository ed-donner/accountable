import { describe, expect, it } from 'vitest'
import { deal } from '../test/fixtures'
import { applyMove, groupByStage, openTotals, totals } from './board'

const usual = { new: 10, qualified: 25, proposal: 50, negotiation: 75, won: 100, lost: 0 }
const today = '2026-06-15'
const board = [
  deal({ id: 1, name: 'a', stage: 'new', position: 0 }),
  deal({ id: 2, name: 'b', stage: 'new', position: 1 }),
  deal({ id: 3, name: 'c', stage: 'new', position: 2 }),
  deal({ id: 4, name: 'x', stage: 'proposal', position: 0, value: 2000, probability: 50, expected_value: 1000 }),
  deal({ id: 5, name: 'y', stage: 'proposal', position: 1, value: 4000, probability: 40, expected_value: 1600 }),
  deal({ id: 6, name: 'w', stage: 'won', position: 0, value: 9000, probability: 100, expected_value: 9000 }),
]
const names = (deals: ReturnType<typeof applyMove>, stage: keyof ReturnType<typeof groupByStage>) =>
  groupByStage(deals)[stage].map((d) => `${d.name}${d.position}`)

describe('applyMove matches the backend (R72)', () => {
  it('reorders within a column with dense positions', () => {
    const after = applyMove(board, 1, 'new', 2, usual, today)
    expect(names(after, 'new')).toEqual(['b0', 'c1', 'a2'])
  })
  it('moves across columns, closing and opening gaps', () => {
    const after = applyMove(board, 2, 'proposal', 1, usual, today)
    expect(names(after, 'new')).toEqual(['a0', 'c1'])
    expect(names(after, 'proposal')).toEqual(['x0', 'b1', 'y2'])
  })
  it('puts an index past the end last', () => {
    expect(names(applyMove(board, 1, 'proposal', 99, usual, today), 'proposal')).toEqual(['x0', 'y1', 'a2'])
  })
  it("takes the new stage's usual probability across columns (R31)", () => {
    const moved = applyMove(board, 5, 'negotiation', 0, usual, today).find((d) => d.id === 5)!
    expect([moved.stage, moved.probability, moved.expected_value]).toEqual(['negotiation', 75, 3000])
  })
  it('keeps a hand-set probability within a column', () => {
    expect(applyMove(board, 5, 'proposal', 0, usual, today).find((d) => d.id === 5)!.probability).toBe(40)
  })
  it('closes Won and Lost today and clears late', () => {
    const late = [...board, deal({ id: 7, stage: 'negotiation', position: 0, close_date: '2026-06-01', is_late: true })]
    const moved = applyMove(late, 7, 'won', 0, usual, today).find((d) => d.id === 7)!
    expect([moved.close_date, moved.is_late]).toEqual([today, false])
  })
})

describe('totals (R73)', () => {
  it('per column: count, value and expected revenue', () => {
    expect(totals(groupByStage(board).proposal)).toEqual({ count: 2, value: 6000, expected: 2600 })
  })
  it('the board counts open deals only', () => {
    expect(openTotals(board)).toEqual({ count: 5, value: 9000, expected: 2900 })
  })
  it('change as soon as a card moves', () => {
    const after = applyMove(board, 1, 'won', 0, usual, today)
    expect(openTotals(after).count).toBe(4)
    expect(totals(groupByStage(after).won).count).toBe(2)
  })
})
