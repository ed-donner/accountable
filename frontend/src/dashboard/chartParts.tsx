import type { ReactNode } from 'react'
import { parseDate } from '../lib/format'

const monthName = new Intl.DateTimeFormat('en-US', { month: 'short', year: 'numeric' })
const monthLetter = new Intl.DateTimeFormat('en-US', { month: 'narrow' })

/** "Dec 2026" and "D" for a `YYYY-MM` month. */
export const monthLabels = (month: string) => {
  const date = parseDate(`${month}-01`)
  return { name: monthName.format(date), letter: monthLetter.format(date) }
}

export const axisTick = { fontFamily: 'JetBrains Mono', fontSize: 11, fill: 'var(--muted)' }

/** The tooltip box shared by the charts. */
export function ChartTip({ active, title, children }: { active?: boolean; title?: string; children: ReactNode }) {
  if (!active) return null
  return (
    <div className="chart-tip">
      <div className="chart-tip-title">{title}</div>
      {children}
    </div>
  )
}
