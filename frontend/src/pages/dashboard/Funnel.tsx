import { Link } from 'react-router'
import type { DashboardData } from '../../api/types'
import { formatMoney, formatMoneyCompact, plural } from '../../lib/format'
import { STAGE_COLORS, STAGE_LABELS } from '../../lib/stages'

/** R63: one band per open stage plus Won; each band's width is the value reaching that stage. */
export function Funnel({ funnel }: { funnel: DashboardData['funnel'] }) {
  const max = Math.max(1, ...funnel.map((f) => f.value))
  return (
    <section className="panel" aria-labelledby="funnel-title">
      <div className="panel-head">
        <h2 id="funnel-title">Pipeline funnel</h2>
        <span className="muted small">USD</span>
      </div>
      <ol className="funnel" aria-label="Value reaching each stage">
        {funnel.map((f) => {
          const c = STAGE_COLORS[f.stage]
          return (
            <li key={f.stage}>
              <Link
                to="/pipeline"
                className="funnel-band"
                style={{ width: `${Math.max(34, (f.value / max) * 100)}%`, background: c.bg, color: c.fg }}
                title={`${STAGE_LABELS[f.stage]}: ${formatMoney(f.value)}, ${plural(f.count, 'deal')}`}
                aria-label={`${STAGE_LABELS[f.stage]}: ${formatMoney(f.value)}, ${plural(f.count, 'deal')}`}
              >
                <span>{STAGE_LABELS[f.stage]}</span>
                <span className="num">
                  {formatMoneyCompact(f.value)} · {f.count}
                </span>
              </Link>
            </li>
          )
        })}
      </ol>
      <p className="muted small" style={{ marginTop: 12 }}>
        Counts open deals at each stage or later, plus deals won in the last 12 months.
      </p>
    </section>
  )
}
