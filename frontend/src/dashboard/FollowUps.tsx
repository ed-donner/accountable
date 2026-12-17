import { Link } from 'react-router'
import { useSaveActivity } from '../api/queries'
import type { Dashboard, FollowUp } from '../api/types'
import { TypeIcon } from '../components/TypeIcon'
import { useFormat } from '../i18n/useFormat'
import { useT } from '../i18n/useT'

function Item({ item, today }: { item: FollowUp; today: string }) {
  const { t } = useT()
  const { formatShortDate } = useFormat()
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
        aria-label={t('followUps.markDone', { description: item.description })}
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
          ? t('followUps.daysLate', { days: item.days_late })
          : item.follow_up_date === today
            ? t('followUps.today')
            : formatShortDate(item.follow_up_date)}
      </span>
    </li>
  )
}

/** Overdue follow-ups, then those due in the next 7 days. Ticking one marks it done. */
export function FollowUps({ followUps, today }: { followUps: Dashboard['follow_ups']; today: string }) {
  const { t } = useT()
  const { overdue, upcoming } = followUps
  return (
    <section
      className="panel follow-ups"
      style={{ gridColumn: 'span 3', gridRow: 'span 2' }}
      aria-label={t('followUps.title')}
    >
      <h2>{t('followUps.title')}</h2>
      <p className="sub">{t('followUps.sub')}</p>
      <div className="follow-ups-list">
        {overdue.length + upcoming.length === 0 && (
          <div className="empty">
            <p className="serif">{t('followUps.empty')}</p>
          </div>
        )}
        {overdue.length > 0 && (
          <>
            <div className="group over-group">
              <span>{t('followUps.overdue')}</span>
              <span>{overdue.length}</span>
            </div>
            <ul aria-label={t('followUps.overdue')}>
              {overdue.map((f) => (
                <Item key={f.id} item={f} today={today} />
              ))}
            </ul>
          </>
        )}
        {upcoming.length > 0 && (
          <>
            <div className="group">
              <span>{t('followUps.next7')}</span>
              <span>{upcoming.length}</span>
            </div>
            <ul aria-label={t('followUps.next7')}>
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
