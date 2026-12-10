import type { Deal } from '../api/types'
import { isOpenStage, STAGE_IDS, type StageId } from './stages'

export type Columns = Record<StageId, Deal[]>

/** Deals grouped by stage, each column in board order. */
export function groupByStage(deals: Deal[]): Columns {
  const cols = Object.fromEntries(STAGE_IDS.map((s) => [s, [] as Deal[]])) as Columns
  for (const d of deals) cols[d.stage].push(d)
  for (const s of STAGE_IDS) cols[s].sort((a, b) => a.position - b.position)
  return cols
}

export interface Totals {
  count: number
  value: number
  expected: number
}

export function totals(deals: Deal[]): Totals {
  return deals.reduce(
    (t, d) => ({ count: t.count + 1, value: t.value + d.value, expected: t.expected + d.expected_value }),
    { count: 0, value: 0, expected: 0 },
  )
}

/** R73: the board header counts open deals only. */
export function openTotals(deals: Deal[]): Totals {
  return totals(deals.filter((d) => isOpenStage(d.stage)))
}

/**
 * The board after moving one deal to `stage` at `index`, as the backend will save it (R72),
 * so the screen can update before the server answers (R73). Across columns the deal takes the
 * stage's usual probability (from /api/meta) and Won or Lost close today (R31).
 */
export function applyMove(
  deals: Deal[],
  id: number,
  stage: StageId,
  index: number,
  usualProbability: Record<string, number>,
  today: string,
): Deal[] {
  const moving = deals.find((d) => d.id === id)
  if (!moving) return deals
  const cols = groupByStage(deals)
  const from = cols[moving.stage].filter((d) => d.id !== id)
  let moved = moving
  if (stage !== moving.stage) {
    const probability = usualProbability[stage] ?? moving.probability
    const close_date = stage === 'won' || stage === 'lost' ? today : moving.close_date
    moved = {
      ...moving,
      stage,
      probability,
      close_date,
      expected_value: Math.round(moving.value * probability) / 100,
      is_late: isOpenStage(stage) && !!close_date && close_date < today,
    }
  }
  cols[moving.stage] = from
  const target = cols[stage]
  const at = Math.max(0, Math.min(index, target.length))
  cols[stage] = [...target.slice(0, at), moved, ...target.slice(at)]
  return STAGE_IDS.flatMap((s) => cols[s].map((d, position) => (d.position === position ? d : { ...d, position })))
}
