/** The pipeline board as columns of deals, and the moves and totals on it. Pure functions. */
import type { Deal } from '../api/types'
import { todayISO } from '../lib/format'
import { isOpen, OPEN_STAGES, STAGE, STAGES, type Stage } from '../lib/stages'

export type Board = Record<Stage, Deal[]>
export type Totals = { count: number; value: number; expected: number }

/** Deals grouped by stage, each column in position order. */
export function buildBoard(deals: Deal[]): Board {
  const board = Object.fromEntries(STAGES.map((s) => [s, [] as Deal[]])) as Board
  for (const deal of deals) board[deal.stage].push(deal)
  for (const stage of STAGES) board[stage].sort((a, b) => a.position - b.position || a.id - b.id)
  return board
}

/** Every deal on the board, with positions renumbered from 0 in each column. */
export const boardDeals = (board: Board): Deal[] =>
  STAGES.flatMap((s) => board[s].map((d, position) => ({ ...d, position })))

export const findStage = (board: Board, id: number): Stage | undefined =>
  STAGES.find((s) => board[s].some((d) => d.id === id))

/** The deal with its stage changed, as the backend would change it. */
function withStage(deal: Deal, stage: Stage, today: string): Deal {
  if (deal.stage === stage) return deal
  const probability = STAGE[stage].probability
  const close_date = isOpen(stage) ? deal.close_date : today
  const late = isOpen(stage) && close_date < today
  return { ...deal, stage, probability, close_date, late, expected_revenue: (deal.value * probability) / 100 }
}

/** Takes the card out of its column and puts it at `toIndex` in `toStage`'s column. */
export function moveCard(board: Board, id: number, toStage: Stage, toIndex: number, today = todayISO()): Board {
  const fromStage = findStage(board, id)
  if (!fromStage) return board
  const deal = board[fromStage].find((d) => d.id === id)!
  const next = { ...board, [fromStage]: board[fromStage].filter((d) => d.id !== id) }
  const target = [...next[toStage]]
  target.splice(Math.max(0, Math.min(toIndex, target.length)), 0, withStage(deal, toStage, today))
  next[toStage] = target
  return next
}

export function columnTotals(deals: Deal[]): Totals {
  return {
    count: deals.length,
    value: deals.reduce((sum, d) => sum + d.value, 0),
    expected: deals.reduce((sum, d) => sum + d.expected_revenue, 0),
  }
}

/** Total value and expected revenue of the open deals only. */
export function boardTotals(board: Board): Totals {
  return columnTotals(OPEN_STAGES.flatMap((s) => board[s]))
}
