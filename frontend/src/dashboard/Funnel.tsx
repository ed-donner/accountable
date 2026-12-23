import type { DashboardData } from '../api/client'
import { formatPercent, formatTotal } from '../lib/format'
import { stageLabel } from '../lib/stages'

/** L'entonnoir : la valeur ayant atteint chaque étape, en proportion de la première. */
export function Funnel({ steps }: { steps: DashboardData['funnel'] }) {
  const start = steps[0]?.value_cents || 1
  return (
    <section className="panel funnel">
      <h2>Valeur ayant atteint chaque étape</h2>
      <ol>
        {steps.map(({ stage, value_cents }) => {
          const share = (value_cents / start) * 100
          return (
            <li key={stage}>
              <div className="funnel-label">
                <span>
                  {stageLabel(stage)} <span className="funnel-share num">{formatPercent(Math.round(share))}</span>
                </span>
                <span className="num">{formatTotal(value_cents)}</span>
              </div>
              <div className="funnel-bar" data-stage={stage} style={{ width: `${share}%` }} />
            </li>
          )
        })}
      </ol>
    </section>
  )
}
