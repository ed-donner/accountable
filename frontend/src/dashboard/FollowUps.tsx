import { Link } from 'react-router'
import { useSaveActivity } from '../api/queries'
import type { Dashboard, FollowUp } from '../api/types'
import { TypeIcon } from '../components/TypeIcon'
import { formatShortDate } from '../lib/format'

function Item({ item, today }: { item: FollowUp; today: string }) {
  const save = useSaveActivity()
  const on = item.deal
    ? { to: `/deals/${item.deal.id}`, name: item.deal.name }
    : { to: `/contacts/${item.contact!.id}`, name: item.contact!.name }
  const overdue = item.days_late > 0
  return (
    <li className={`task${overdue ? ' over' : ''}`} data-testid="follow-up">
      <input
        type="checkbox"
        className="box"
        aria-label={`Mark done: ${item.description}`}
        disabled={save.isPending}
        onChange={() => save.mutate({ id: item.id, data: { done: true } })}
      />
      <div>
        <div className="task-text">{item.description}</div>
        <div className="task-meta">
          <TypeIcon type={item.type} size={12} />
          <Link to={on.to}>{on.name}</Link>
        </div>
      </div>
      <span className="when">
        {overdue
          ? `${item.days_late}d late`
          : item.follow_up_date === today
            ? 'Today'
            : formatShortDate(item.follow_up_date)}
      </span>
    </li>
  )
}

/** Overdue follow-ups, then those due in the next 7 days. Ticking one marks it done. */
export function FollowUps({ followUps, today }: { followUps: Dashboard['follow_ups']; today: string }) {
  const { overdue, upcoming } = followUps
  return (
    <section className="panel follow-ups" style={{ gridColumn: 'span 3', gridRow: 'span 2' }} aria-label="Follow-ups">
      <h2>Follow-ups</h2>
      <p className="sub">Mark done to clear</p>
      <div className="follow-ups-list">
        {overdue.length + upcoming.length === 0 && (
          <div className="empty">
            <p className="serif">No follow-ups due this week.</p>
          </div>
        )}
        {overdue.length > 0 && (
          <>
            <div className="group over-group">
              <span>Overdue</span>
              <span>{overdue.length}</span>
            </div>
            <ul aria-label="Overdue">
              {overdue.map((f) => (
                <Item key={f.id} item={f} today={today} />
              ))}
            </ul>
          </>
        )}
        {upcoming.length > 0 && (
          <>
            <div className="group">
              <span>Next 7 days</span>
              <span>{upcoming.length}</span>
            </div>
            <ul aria-label="Next 7 days">
              {upcoming.map((f) => (
                <Item key={f.id} item={f} today={today} />
              ))}
            </ul>
          </>
        )}
      </div>
    </section>
  )
}
