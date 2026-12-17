import { Link } from 'react-router'
import type { Dashboard } from '../api/types'
import { fill } from '../i18n/fill'
import { useFormat } from '../i18n/useFormat'
import { useT } from '../i18n/useT'
import { STAGE } from '../lib/stages'

function Change({ now, before }: { now: number; before: number }) {
  const { t } = useT()
  const { money, percent } = useFormat()
  if (before === 0) return <>{t('summary.lastMonth', { value: money(before) })}</>
  const change = (now - before) / before
  const arrow = (
    <span className={change >= 0 ? 'up' : 'down'}>
      {change >= 0 ? '▲' : '▼'} {percent(Math.abs(change))}
    </span>
  )
  return <>{fill(t('summary.change', { value: money(before) }), { change: arrow })}</>
}

/** The Midnight band: four headline figures and expected revenue by open stage. */
export function SummaryBand({ summary, stages }: { summary: Dashboard['summary']; stages: Dashboard['open_stages'] }) {
  const { t } = useT()
  const { money, moneyCompact, percent } = useFormat()
  const max = Math.max(...stages.map((s) => s.expected_revenue), 1)
  const figures = [
    {
      label: t('summary.revenueWon'),
      value: money(summary.revenue_this_month),
      note: <Change now={summary.revenue_this_month} before={summary.revenue_last_month} />,
    },
    {
      label: t('pipeline.openPipeline'),
      value: money(summary.open_value),
      note: t('summary.openDeals', { count: summary.open_count }),
    },
    {
      label: t('column.expectedRevenue'),
      value: money(summary.expected_revenue),
      note: t('summary.valueTimesProbability'),
    },
    {
      label: t('summary.winRate'),
      value: summary.win_rate === null ? '–' : percent(summary.win_rate),
      note: t('summary.wonLost', { won: summary.won_12_months, lost: summary.lost_12_months }),
    },
  ]
  return (
    <section className="band summary" aria-label={t('summary.label')}>
      {figures.map((f) => (
        <div key={f.label} className="figure" data-testid="figure">
          <div className="figure-label">{f.label}</div>
          <div className="figure-value">{f.value}</div>
          <div className="figure-note">{f.note}</div>
        </div>
      ))}
      <Link to="/pipeline" className="stage-bars" aria-label={t('summary.byStageLink')}>
        <div className="figure-label">{t('summary.byStage')}</div>
        {stages.map((s) => (
          <div key={s.stage} className="stage-bar">
            <span>{t(`stage.${s.stage}`)}</span>
            <span className="bar-track">
              <span
                className="bar"
                style={{
                  width: `${(s.expected_revenue / max) * 100}%`,
                  background: s.stage === 'negotiation' ? 'var(--sea-mist)' : STAGE[s.stage].color,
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
