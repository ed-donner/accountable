import { Bar, BarChart, CartesianGrid, Tooltip, XAxis, YAxis } from 'recharts'
import type { Dashboard } from '../api/types'
import { HEX } from '../lib/stages'
import { axisTick, ChartTip, monthLabels } from './chartParts'

/** Deals won and lost each month, side by side. */
export function WonLostChart({ months }: { months: Dashboard['months'] }) {
  const data = months.map((m) => ({ ...monthLabels(m.month), won: m.won, lost: m.lost }))
  const top = Math.max(2, ...data.map((d) => Math.max(d.won, d.lost)))
  return (
    <section className="panel" style={{ gridColumn: 'span 4' }} aria-label="Deals won and lost by month">
      <div className="panel-head" style={{ marginBottom: 0 }}>
        <div>
          <h2>Deals won and lost</h2>
          <p className="sub">By month, last 12 months</p>
        </div>
        <div className="legend">
          <span>
            <i style={{ background: HEX.seaGreen }} />
            Won
          </span>
          <span>
            <i style={{ background: HEX.seaMist }} />
            Lost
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
        <CartesianGrid vertical={false} stroke={HEX.faint} />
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
          cursor={{ fill: 'rgba(205, 216, 219, 0.25)' }}
          content={({ active, payload }) => (
            <ChartTip active={active} title={payload?.[0]?.payload.name}>
              <span className="mono">{payload?.[0]?.payload.won ?? 0}</span> won,{' '}
              <span className="mono">{payload?.[0]?.payload.lost ?? 0}</span> lost
            </ChartTip>
          )}
        />
        <Bar dataKey="won" fill={HEX.seaGreen} radius={[3, 3, 0, 0]} maxBarSize={10} isAnimationActive={false} />
        <Bar dataKey="lost" fill={HEX.seaMist} radius={[3, 3, 0, 0]} maxBarSize={10} isAnimationActive={false} />
      </BarChart>
    </section>
  )
}
