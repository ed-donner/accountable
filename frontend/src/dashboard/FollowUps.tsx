import { TriangleAlert } from 'lucide-react'
import { useState } from 'react'
import { FollowUpCheckbox } from '../activities/FollowUpCheckbox'
import type { Activity } from '../api/client'
import { formatDate } from '../lib/format'
import { ActivityLink } from './ActivityLink'

const SHOWN = 8

export function FollowUps({ followUps }: { followUps: Activity[] }) {
  const [showAll, setShowAll] = useState(false)
  const overdue = followUps.filter(({ is_overdue }) => is_overdue).length
  const shown = showAll ? followUps : followUps.slice(0, SHOWN)
  return (
    <section className="panel feed">
      <h2>Relances{overdue > 0 && `, dont ${overdue} en retard`}</h2>
      {followUps.length === 0 && <p className="soft">Aucune relance à faire.</p>}
      <ul aria-label="Relances">
        {shown.map((activity) => (
          <li key={activity.id}>
            <FollowUpCheckbox activity={activity} />
            <div className="feed-body">
              <p>{activity.description}</p>
              <ActivityLink activity={activity} />
            </div>
            <div className={activity.is_overdue ? 'feed-date late' : 'feed-date'}>
              <span className="num">{formatDate(activity.follow_up_date!)}</span>
              {activity.is_overdue && (
                <span className="late-label">
                  <TriangleAlert size={13} aria-hidden />
                  En retard
                </span>
              )}
            </div>
          </li>
        ))}
      </ul>
      {followUps.length > SHOWN && (
        <button className="button small" type="button" onClick={() => setShowAll(!showAll)}>
          {showAll ? 'Réduire' : `Tout afficher (${followUps.length})`}
        </button>
      )}
    </section>
  )
}
