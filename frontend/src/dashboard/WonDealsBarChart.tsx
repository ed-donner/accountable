import { Bar, BarChart, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { formatMonth, plural } from '../lib/format'
import { AXIS_TEXT, CHART_HEIGHT, ChartPanel, type Month, MonthTooltip, VALUE_TEXT } from './ChartPanel'

const format = (month: Month) => plural(month.won_count, 'affaire gagnée', 'affaires gagnées')

export function WonDealsBarChart({ months }: { months: Month[] }) {
  return (
    <ChartPanel title="Affaires gagnées par mois" className="won-deals" months={months} format={format}>
      <ResponsiveContainer width="100%" height={CHART_HEIGHT}>
        <BarChart data={months} margin={{ top: 26, right: 0, bottom: 0, left: 0 }} accessibilityLayer={false}>
          <XAxis
            dataKey="month"
            tickFormatter={formatMonth}
            tick={AXIS_TEXT}
            tickLine={false}
            axisLine={{ stroke: 'var(--sunken)' }}
            interval={0}
          />
          {/* Au moins deux affaires de hauteur : une seule vente ne remplit pas le graphique. */}
          <YAxis hide domain={[0, (max: number) => Math.max(max, 2)]} />
          <Tooltip
            content={<MonthTooltip format={format} />}
            cursor={{ fill: 'var(--page)', radius: 8 }}
            isAnimationActive={false}
          />
          <Bar
            dataKey="won_count"
            fill="var(--ink)"
            radius={[5, 5, 0, 0]}
            maxBarSize={36}
            // Une hauteur invisible, sans laquelle Recharts n'écrit pas les zéros.
            minPointSize={0.01}
            isAnimationActive={false}
          >
            <LabelList dataKey="won_count" position="top" offset={8} style={VALUE_TEXT} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </ChartPanel>
  )
}
