import { useRef, useState } from 'react'
import { request } from '../../api'
import { isClosed, stageDefaults, stages, type Cents, type Deal, type Stage } from '../deals/api'

export interface StageTotals {
  count: number
  value_cents: Cents
  expected_cents: Cents | null
}

export interface DealTotals {
  open_value_cents: Cents
  expected_cents: Cents
  stages: Record<Stage, StageTotals>
}

export interface Board {
  deals: Deal[]
  totals: DealTotals
}

export interface Move {
  id: number
  stage: Stage
  position: number
}

export function columnDeals(deals: Deal[], stage: Stage, exclude?: number) {
  return deals.filter((deal) => deal.stage === stage && deal.id !== exclude).sort((a, b) => a.position - b.position)
}

export function totalDeals(deals: Deal[]): DealTotals {
  let total = 0n
  let weightedTotal = 0n
  const jsonCents = (cents: bigint) => cents <= BigInt(Number.MAX_SAFE_INTEGER) ? Number(cents) : cents.toString()
  const rounded = (weighted: bigint) => jsonCents((weighted + 5000n) / 10000n)
  const columns = stages.map((stage) => {
    const column = columnDeals(deals, stage)
    const value = column.reduce((sum, deal) => sum + BigInt(deal.value_cents), 0n)
    let expected = null
    if (!isClosed(stage)) {
      const weighted = column.reduce((sum, deal) => sum + BigInt(deal.value_cents) * BigInt(deal.probability_bps), 0n)
      total += value
      weightedTotal += weighted
      expected = rounded(weighted)
    }
    return [stage, { count: column.length, value_cents: jsonCents(value), expected_cents: expected }] as const
  })
  return {
    open_value_cents: jsonCents(total),
    expected_cents: rounded(weightedTotal),
    stages: Object.fromEntries(columns) as DealTotals['stages'],
  }
}

export function proposedBoard(board: Board, move: Move, today: string): Board {
  const original = board.deals.find((deal) => deal.id === move.id)!
  const moved = original.stage === move.stage ? original : {
    ...original,
    stage: move.stage,
    probability_bps: stageDefaults[move.stage],
    actual_close_date: isClosed(move.stage) ? original.actual_close_date ?? today : null,
  }
  const records = stages.flatMap((stage) => {
    const column = columnDeals(board.deals, stage, move.id)
    if (stage === move.stage) column.splice(move.position, 0, moved)
    return column.map((deal, position) => ({ ...deal, position }))
  })
  return { deals: records, totals: totalDeals(records) }
}

export function useBoardMoves(board: Board, today: string, onSaved: (result: Board) => void) {
  const lock = useRef(false)
  const [optimistic, setOptimistic] = useState<Board>()
  const [failure, setFailure] = useState<{ move: Move; message: string }>()
  async function save(move: Move) {
    if (lock.current) return
    const original = board.deals.find((deal) => deal.id === move.id)
    if (!original || (original.stage === move.stage && original.position === move.position)) return
    lock.current = true
    setFailure(undefined)
    setOptimistic(proposedBoard(board, move, today))
    try {
      const result = await request<Board>(`/pipeline/${move.id}/move`, 'PUT', { stage: move.stage, position: move.position })
      onSaved(result)
    } catch (error) {
      setFailure({ move, message: (error as Error).message })
    } finally {
      lock.current = false
      setOptimistic(undefined)
    }
  }
  return { board: optimistic ?? board, pending: Boolean(optimistic), failure, save }
}
