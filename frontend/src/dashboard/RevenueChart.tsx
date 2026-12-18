import { Area, AreaChart, CartesianGrid, Tooltip, XAxis, YAxis, type LabelProps } from 'recharts'
import type { Dashboard } from '../api/types'
import { fill } from '../i18n/fill'
import { useFormat } from '../i18n/useFormat'
import { useT } from '../i18n/useT'
import { localeOf } from '../i18n/languages'
import type { Format } from '../lib/format'
import { axisTick, axisWidth, ChartTip, monthLabels } from './chartParts'

/** The current month's revenue, written beside its point. */
function makeLastLabel(lastIndex: number, money: Format['money']) {
  return function LastLabel({ x, y, value, index }: LabelProps & { index?: number }) {
    if (index !== lastIndex) return null
    return (
      <text x={Number(x) - 8} y={Number(y) - 12} textAnchor="end" className="point-label">
        {money(Number(value))}
      </text>
    )
  }
}

/** Revenue won each month: a Sea Green line with a soft fill under it. */
export function RevenueChart({ months }: { months: Dashboard['months'] }) {
  const { t, language } = useT()
  const { money, moneyCompact } = useFormat()
  const data = months.map((m) => ({ ...monthLabels(m.month, localeOf(language)), revenue: m.revenue }))
  return (
    <section className="panel" style={{ gridColumn: 'span 5' }} aria-label={t('revenue.label')}>
      <h2>{t('revenue.title')}</h2>
      <p className="sub">{t('chart.byMonth')}</p>
      <AreaChart
        responsive
        data={data}
        style={{ width: '100%', height: 230, marginTop: 12 }}
        margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
      >
        <defs>
          <linearGradient id="revenue-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--sea-green)" stopOpacity={0.28} />
            <stop offset="100%" stopColor="var(--sea-green)" stopOpacity={0.02} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} stroke="var(--faint)" />
        <XAxis dataKey="letter" tick={axisTick} axisLine={false} tickLine={false} interval={0} />
        <YAxis
          tickFormatter={moneyCompact}
          tickCount={4}
          tick={axisTick}
          axisLine={false}
          tickLine={false}
          width={axisWidth([moneyCompact(999_000), moneyCompact(1_500_000)])}
        />
        <Tooltip
          cursor={{ stroke: 'var(--sea-mist)' }}
          content={({ active, payload }) => (
            <ChartTip active={active} title={payload?.[0]?.payload.name}>
              {fill(t('revenue.tip'), {
                value: <span className="mono">{money(Number(payload?.[0]?.value ?? 0))}</span>,
              })}
            </ChartTip>
          )}
        />
        <Area
          type="linear"
          dataKey="revenue"
          stroke="var(--sea-green)"
          strokeWidth={2.5}
          fill="url(#revenue-fill)"
          dot={{ r: 3, fill: 'var(--sea-green)', strokeWidth: 0 }}
          activeDot={{ r: 5, fill: 'var(--sea-green)', stroke: 'var(--panel)', strokeWidth: 2 }}
          label={makeLastLabel(data.length - 1, money)}
          isAnimationActive={false}
        />
      </AreaChart>
    </section>
  )
}
