import { Bar, BarChart, CartesianGrid, Tooltip, XAxis, YAxis } from 'recharts'
import type { Dashboard } from '../api/types'
import { fill } from '../i18n/fill'
import { localeOf } from '../i18n/languages'
import { useT } from '../i18n/useT'
import { axisTick, ChartTip, monthLabels } from './chartParts'

/** Deals won and lost each month, side by side. */
export function WonLostChart({ months }: { months: Dashboard['months'] }) {
  const { t, language } = useT()
  const data = months.map((m) => ({ ...monthLabels(m.month, localeOf(language)), won: m.won, lost: m.lost }))
  const top = Math.max(2, ...data.map((d) => Math.max(d.won, d.lost)))
  return (
    <section className="panel" style={{ gridColumn: 'span 4' }} aria-label={t('wonLost.label')}>
      <div className="panel-head" style={{ marginBottom: 0 }}>
        <div>
          <h2>{t('wonLost.title')}</h2>
          <p className="sub">{t('chart.byMonth')}</p>
        </div>
        <div className="legend">
          <span>
            <i style={{ background: 'var(--sea-green)' }} />
            {t('wonLost.won')}
          </span>
          <span>
            <i style={{ background: 'var(--sea-mist)' }} />
            {t('wonLost.lost')}
          </span>
        </div>
      </div>
      <BarChart
        responsive
        data={data}
        style={{ width: '100%', height: 230, marginTop: 12 }}
        margin={{ top: 8, right: 4, left: 0, bottom: 0 }}
        barGap={2}
      >
        <CartesianGrid vertical={false} stroke="var(--faint)" />
        <XAxis dataKey="letter" tick={axisTick} axisLine={false} tickLine={false} interval={0} />
        <YAxis
          domain={[0, top]}
          tickCount={Math.min(top, 4) + 1}
          allowDecimals={false}
          tick={axisTick}
          axisLine={false}
          tickLine={false}
          width={28}
        />
        <Tooltip
          cursor={{ fill: 'var(--chart-cursor)' }}
          content={({ active, payload }) => (
            <ChartTip active={active} title={payload?.[0]?.payload.name}>
              {fill(t('wonLost.tip'), {
                won: <span className="mono">{payload?.[0]?.payload.won ?? 0}</span>,
                lost: <span className="mono">{payload?.[0]?.payload.lost ?? 0}</span>,
              })}
            </ChartTip>
          )}
        />
        <Bar dataKey="won" fill="var(--sea-green)" radius={[3, 3, 0, 0]} maxBarSize={10} isAnimationActive={false} />
        <Bar dataKey="lost" fill="var(--sea-mist)" radius={[3, 3, 0, 0]} maxBarSize={10} isAnimationActive={false} />
      </BarChart>
    </section>
  )
}
