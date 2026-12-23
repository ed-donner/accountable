import { ActivityIcon } from '../activities/types'
import type { Activity } from '../api/client'
import { formatDate, formatTime } from '../lib/format'
import { ActivityLink } from './ActivityLink'

export function RecentActivity({ activities }: { activities: Activity[] }) {
  return (
    <section className="panel feed">
      <h2>Activité récente</h2>
      {activities.length === 0 && <p className="soft">Aucune activité.</p>}
      <ul aria-label="Activité récente">
        {activities.map((activity) => (
          <li key={activity.id}>
            <span className="feed-icon">
              <ActivityIcon type={activity.type} />
            </span>
            <div className="feed-body">
              <p>{activity.description}</p>
              <ActivityLink activity={activity} />
            </div>
            <span className="feed-date num" title={formatTime(activity.occurred_at)}>
              {formatDate(activity.occurred_at)}
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}
