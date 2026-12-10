import { useState } from 'react'
import { Link } from 'react-router'
import { useSetDone } from '../../api/hooks'
import type { Activity } from '../../api/types'
import { EmptyState } from '../../components/EmptyState'
import { daysBetween, formatShortDate } from '../../lib/format'

function when(a: Activity, today: string): { text: string; kind: 'overdue' | 'today' | 'soon' } {
  const d = daysBetween(today, a.follow_up_date!)
  if (d < 0) return { text: `${-d}d late`, kind: 'overdue' }
  if (d === 0) return { text: 'Today', kind: 'today' }
  if (d === 1) return { text: 'Tomorrow', kind: 'soon' }
  return { text: formatShortDate(a.follow_up_date!), kind: 'soon' }
}

/** R65: overdue and coming up (today to 7 days ahead), soonest first, each with a done box (R54). */
export function FollowUps({ overdue, upcoming, today }: { overdue: Activity[]; upcoming: Activity[]; today: string }) {
  const setDone = useSetDone()
  const [ticked, setTicked] = useState<Set<number>>(new Set())
  const all = [...overdue, ...upcoming]
  const tick = (id: number) => {
    setTicked((t) => new Set(t).add(id))
    setDone.mutate({ id, done: true }, { onError: () => setTicked((t) => new Set([...t].filter((x) => x !== id))) })
  }
  return (
    <section className="panel" aria-labelledby="followups-title">
      <div className="panel-head">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <h2 id="followups-title">Follow-ups</h2>
          {overdue.length > 0 && <span className="badge late">{overdue.length} overdue</span>}
          <span className="badge" style={{ background: 'var(--bg)' }}>
            {upcoming.length} this week
          </span>
        </div>
      </div>
      {all.length === 0 ? (
        <EmptyState title="Nothing to follow up this week.">Log an activity with a follow-up date and it shows here.</EmptyState>
      ) : (
        <div className="follow-cards">
          {[
            ['Overdue', overdue],
            ['Coming up', upcoming],
          ].map(([label, items]) =>
            (items as Activity[]).length ? (
              <div key={label as string} className="follow-group" role="group" aria-label={label as string}>
                <h3 className="muted small follow-group-title">{label as string}</h3>
                {(items as Activity[]).map((a) => {
                  const w = when(a, today)
                  const done = ticked.has(a.id)
                  return (
                    <div key={a.id} className={`follow-card ${w.kind}${done ? ' done' : ''}`}>
                      <input type="checkbox" className="check" checked={done} disabled={done} onChange={() => tick(a.id)} aria-label={`Mark done: ${a.description}`} />
                      <div style={{ flex: 1 }}>
                        <div className={done ? 'done-text' : undefined}>{a.description}</div>
                        <div className="muted small">
                          {a.deal_id && <Link to={`/deals/${a.deal_id}`}>{a.deal_name}</Link>}
                          {a.deal_id && a.contact_id && ' · '}
                          {a.contact_id && <Link to={`/contacts/${a.contact_id}`}>{a.contact_name}</Link>}
                        </div>
                      </div>
                      <span className={`small follow-when ${w.kind}`}>{w.text}</span>
                    </div>
                  )
                })}
              </div>
            ) : null,
          )}
        </div>
      )}
    </section>
  )
}
