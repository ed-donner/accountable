import {
  Area,
  CartesianGrid,
  ComposedChart,
  LabelList,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { formatMonth, formatTotal } from '../lib/format'
import { AXIS_TEXT, CHART_HEIGHT, ChartPanel, type Month, MonthTooltip, NUMBER_TEXT, VALUE_TEXT } from './ChartPanel'

const format = (month: Month) => formatTotal(month.won_value_cents)

export function RevenueLineChart({ months }: { months: Month[] }) {
  return (
    <ChartPanel title="Chiffre d'affaires gagné par mois" className="revenue" months={months} format={format}>
      <ResponsiveContainer width="100%" height={CHART_HEIGHT}>
        <ComposedChart data={months} margin={{ top: 26, right: 0, bottom: 0, left: 0 }} accessibilityLayer={false}>
          <CartesianGrid vertical={false} stroke="var(--sunken)" />
          <XAxis
            dataKey="month"
            tickFormatter={formatMonth}
            tick={AXIS_TEXT}
            tickLine={false}
            axisLine={false}
            interval={0}
            padding={{ left: 40, right: 44 }}
          />
          <YAxis
            width="auto"
            tickFormatter={formatTotal}
            tick={{ ...AXIS_TEXT, ...NUMBER_TEXT }}
            tickLine={false}
            axisLine={false}
            // Sans aucune vente, l'axe garde une hauteur.
            domain={[0, months.some(({ won_value_cents }) => won_value_cents > 0) ? 'auto' : 100_000]}
          />
          <Tooltip
            content={<MonthTooltip format={format} />}
            cursor={{ stroke: 'var(--control)', strokeWidth: 1 }}
            isAnimationActive={false}
          />
          <Area
            dataKey="won_value_cents"
            type="linear"
            stroke="none"
            fill="var(--green)"
            fillOpacity={0.13}
            activeDot={false}
            isAnimationActive={false}
          />
          <Line
            dataKey="won_value_cents"
            type="linear"
            stroke="var(--green-dark)"
            strokeWidth={2.5}
            dot={{ r: 5, fill: 'var(--green-dark)', stroke: 'var(--panel)', strokeWidth: 2, fillOpacity: 1 }}
            activeDot={{ r: 6.5, fill: 'var(--green-dark)', stroke: 'var(--panel)', strokeWidth: 2 }}
            isAnimationActive={false}
          >
            <LabelList
              dataKey="won_value_cents"
              position="top"
              offset={11}
              formatter={(value) => formatTotal(Number(value))}
              style={VALUE_TEXT}
            />
          </Line>
        </ComposedChart>
      </ResponsiveContainer>
    </ChartPanel>
  )
}
