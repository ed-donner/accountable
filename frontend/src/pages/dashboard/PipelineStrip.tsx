import { Link } from 'react-router'
import type { DashboardData } from '../../api/types'
import { StageBadge } from '../../components/Badge'
import { formatMoney } from '../../lib/format'
import { isOpenStage } from '../../lib/stages'

/** Six stage cards, open stages first in weight; this is also the stage breakdown (R64). */
export function PipelineStrip({ stages, lateCount }: { stages: DashboardData['stages']; lateCount: number }) {
  return (
    <section aria-labelledby="strip-title" className="stack" style={{ gap: 12 }}>
      <div className="panel-head" style={{ marginBottom: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <h2 id="strip-title">Pipeline</h2>
          {lateCount > 0 && <span className="badge late">{lateCount} late</span>}
        </div>
        <Link to="/pipeline">Open the board →</Link>
      </div>
      <div className="strip">
        {stages.map((s) => {
          const open = isOpenStage(s.stage)
          return (
            <Link
              key={s.stage}
              to="/pipeline"
              className={`strip-card${open ? '' : ' closed'}`}
              aria-label={`${s.stage} stage: ${s.count} deals, ${formatMoney(s.value)}`}
              data-stage={s.stage}
            >
              <div className="strip-top">
                <StageBadge stage={s.stage} />
                <span className="num muted">{s.count}</span>
              </div>
              <div className="num strip-value">{formatMoney(s.value)}</div>
              <div className="muted small">
                {open ? (
                  <>
                    Expected <span className="num">{formatMoney(s.expected ?? 0)}</span>
                  </>
                ) : (
                  'Last 12 months'
                )}
              </div>
              <div className="chips">
                {s.top.map((d) => (
                  <span key={d.id} className="chip">
                    <span className="chip-name">{d.name}</span>
                    {d.is_late ? (
                      <span className="late-date">Late</span>
                    ) : (
                      <span className="num muted">{formatMoney(d.value).replace(' USD', '')}</span>
                    )}
                  </span>
                ))}
              </div>
            </Link>
          )
        })}
      </div>
    </section>
  )
}
