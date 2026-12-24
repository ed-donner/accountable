import type { Activity } from '../activities/api'
import type { Cents } from '../deals/api'
import type { DealTotals } from '../pipeline/api'

export interface WonMonth {
  month: string
  count: number
  value_cents: Cents
}

export interface DashboardData {
  today: string
  totals: DealTotals
  won_months: WonMonth[]
  overdue: Activity[]
  upcoming: Activity[]
  recent: Activity[]
}
