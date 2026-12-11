import { Link } from 'react-router'
import type { Dashboard } from '../api/types'
import { money, moneyCompact, percent } from '../lib/format'
import { STAGE, STAGE_HEX } from '../lib/stages'

function Change({ now, before }: { now: number; before: number }) {
  if (before === 0) return <>{money(before)} last month</>
  const change = (now - before) / before
  return (
    <>
      <span className={change >= 0 ? 'up' : 'down'}>
        {change >= 0 ? '▲' : '▼'} {percent(Math.abs(change))}
      </span>{' '}
      from {money(before)}
    </>
  )
}

/** The Midnight band: four headline figures and expected revenue by open stage. */
export function SummaryBand({ summary, stages }: { summary: Dashboard['summary']; stages: Dashboard['open_stages'] }) {
  const max = Math.max(...stages.map((s) => s.expected_revenue), 1)
  const figures = [
    {
      label: 'Revenue won this month',
      value: money(summary.revenue_this_month),
      note: <Change now={summary.revenue_this_month} before={summary.revenue_last_month} />,
    },
    {
      label: 'Open pipeline',
      value: money(summary.open_value),
      note: `${summary.open_count} open deal${summary.open_count === 1 ? '' : 's'}`,
    },
    { label: 'Expected revenue', value: money(summary.expected_revenue), note: 'Value × probability' },
    {
      label: 'Win rate, 12 months',
      value: summary.win_rate === null ? '–' : percent(summary.win_rate),
      note: `${summary.won_12_months} won, ${summary.lost_12_months} lost`,
    },
  ]
  return (
    <section className="band summary" aria-label="Summary">
      {figures.map((f) => (
        <div key={f.label} className="figure" data-testid="figure">
          <div className="figure-label">{f.label}</div>
          <div className="figure-value">{f.value}</div>
          <div className="figure-note">{f.note}</div>
        </div>
      ))}
      <Link to="/pipeline" className="stage-bars" aria-label="Expected revenue by open stage. Open the pipeline">
        <div className="figure-label">Expected revenue by open stage</div>
        {stages.map((s) => (
          <div key={s.stage} className="stage-bar">
            <span>{STAGE[s.stage].label}</span>
            <span className="bar-track">
              <span
                className="bar"
                style={{
                  width: `${(s.expected_revenue / max) * 100}%`,
                  background: s.stage === 'negotiation' ? 'var(--sea-mist)' : STAGE_HEX[s.stage],
                }}
              />
            </span>
            <span className="mono">{moneyCompact(s.expected_revenue)}</span>
          </div>
        ))}
      </Link>
    </section>
  )
}
