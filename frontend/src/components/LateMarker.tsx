import { daysBetween, formatDate } from '../lib/format'

/** A close date, in Raspberry with a "Late" badge when the deal is late (R17, R35). Text, not only colour (§5.6). */
export function CloseDate({ date, late }: { date: string | null; late: boolean }) {
  if (!late) return <span className="mono">{formatDate(date)}</span>
  return (
    <span style={{ display: 'inline-flex', gap: 8, alignItems: 'center' }}>
      <span className="mono late-date">{formatDate(date)}</span>
      <span className="badge late">Late</span>
    </span>
  )
}

/** "Late · 12 days" for board cards (R71). */
export function LatePill({ date, today = new Date() }: { date: string; today?: Date | string }) {
  const days = daysBetween(date, today)
  return (
    <span className="badge late">
      Late · {days} {days === 1 ? 'day' : 'days'}
    </span>
  )
}
