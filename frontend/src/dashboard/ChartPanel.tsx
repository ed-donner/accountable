import type { ReactNode } from 'react'
import type { DashboardData } from '../api/client'
import { formatLongMonth } from '../lib/format'

export type Month = DashboardData['months'][number]

export const CHART_HEIGHT = 250
export const AXIS_TEXT = { fill: 'var(--ink-soft)', fontSize: 12 }
export const NUMBER_TEXT = {
  fontFamily: 'var(--mono)',
  fontVariantLigatures: 'none',
  letterSpacing: '-0.03em',
  wordSpacing: '-0.22em',
} as const
/** Une valeur écrite sur un graphique, avec un halo blanc pour rester lisible sur les tracés. */
export const VALUE_TEXT = {
  ...NUMBER_TEXT,
  fill: 'var(--ink)',
  fontSize: 12.5,
  fontWeight: 600,
  paintOrder: 'stroke',
  stroke: 'var(--panel)',
  strokeWidth: 5,
  strokeLinejoin: 'round',
} as const

/** Un graphique et ses chiffres sous forme de tableau, pour les lecteurs d'écran. */
export function ChartPanel({
  title,
  className,
  months,
  format,
  children,
}: {
  title: string
  className: string
  months: Month[]
  format: (month: Month) => string
  children: ReactNode
}) {
  return (
    <section className={`panel ${className}`}>
      <h2>{title}</h2>
      <div className="chart" aria-hidden>
        {children}
      </div>
      <table className="sr-only" aria-label={title}>
        <tbody>
          {months.map((month) => (
            <tr key={month.month}>
              <th scope="row">{formatLongMonth(month.month)}</th>
              <td>{format(month)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}

/** La bulle affichée au survol d'un mois. */
export function MonthTooltip({
  active,
  payload,
  format,
}: {
  active?: boolean
  payload?: readonly { payload?: Month }[]
  format: (month: Month) => string
}) {
  const month = payload?.[0]?.payload
  if (!active || !month) return null
  return (
    <div className="chart-tooltip">
      {formatLongMonth(month.month)}
      <b className="num">{format(month)}</b>
    </div>
  )
}
