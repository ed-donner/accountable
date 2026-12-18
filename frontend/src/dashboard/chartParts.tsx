import type { ReactNode } from 'react'
import { parseDate } from '../lib/format'

/** "Dec 2026" and "D" for a `YYYY-MM` month, in the locale's language. */
export const monthLabels = (month: string, locale: string) => {
  const date = parseDate(`${month}-01`)
  const name = new Intl.DateTimeFormat(locale, { month: 'short', year: 'numeric' }).format(date)
  const letter = new Intl.DateTimeFormat(locale, { month: 'narrow' }).format(date)
  return { name, letter }
}

export const axisTick = { fontFamily: 'JetBrains Mono', fontSize: 11, fill: 'var(--muted)' }

const MONO_ADVANCE = 0.6 * axisTick.fontSize

/** A value axis wide enough for the longest of these labels in the monospaced tick font, and never under 52px. */
export const axisWidth = (labels: string[]) =>
  Math.max(52, Math.ceil(Math.max(...labels.map((label) => label.length)) * MONO_ADVANCE) + 16)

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
