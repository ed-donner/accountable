// Le pipeline sans affichage : places des cartes, déplacement local et totaux.
import type { Deal, DealMove, Stage } from '../api/client'
import { today } from '../lib/format'
import { STAGES, isOpen, stageInfo } from '../lib/stages'

export type Board = Record<Stage, Deal[]>

export interface Move extends DealMove {
  id: number
}

/** Les affaires par colonne, dans l'ordre de leurs places. */
export function toBoard(deals: Deal[]): Board {
  const board = Object.fromEntries(STAGES.map(({ id }) => [id, [] as Deal[]])) as Board
  for (const deal of deals.toSorted((a, b) => a.position - b.position)) board[deal.stage].push(deal)
  return board
}

/** Montre une carte à une autre place, sans changer l'affaire : l'aperçu pendant le déplacement. */
export function relocate(board: Board, { id, stage, position }: Move): Board {
  const deal = Object.values(board)
    .flat()
    .find((candidate) => candidate.id === id)
  if (!deal) return board
  const next = Object.fromEntries(
    Object.entries(board).map(([key, column]) => [key, column.filter((other) => other.id !== id)]),
  ) as Board
  next[stage].splice(position, 0, deal)
  return next
}

/** Les affaires après un déplacement, avec les mêmes effets que le backend (spec 1.5). */
export function applyMove(deals: Deal[], move: Move, day = today()): Deal[] {
  const board = relocate(toBoard(deals), move)
  return STAGES.flatMap(({ id: stage }) =>
    board[stage].map((deal, position) => ({
      ...deal,
      position,
      ...(deal.id === move.id && deal.stage !== stage && changeStage(deal, stage, day)),
    })),
  )
}

function changeStage(deal: Deal, stage: Stage, day: string): Partial<Deal> {
  const close_date = isOpen(stage) ? deal.close_date : day
  return {
    stage,
    probability: stageInfo(stage).probability,
    close_date,
    is_overdue: isOpen(stage) && close_date !== null && close_date < day,
  }
}

export interface Totals {
  count: number
  value: number
  expected: number
}

/** Valeur et chiffre d'affaires attendu, en centimes, arrondi une seule fois comme dans le backend. */
export function totals(deals: Deal[]): Totals {
  const sum = (amount: (deal: Deal) => number) => deals.reduce((total, deal) => total + amount(deal), 0)
  return {
    count: deals.length,
    value: sum((deal) => deal.value_cents),
    expected: Math.floor((sum((deal) => deal.value_cents * deal.probability) + 50) / 100),
  }
}

export const openTotals = (deals: Deal[]) => totals(deals.filter(({ stage }) => isOpen(stage)))
