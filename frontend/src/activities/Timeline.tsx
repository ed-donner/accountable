import { Pencil, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import type { Activity } from '../api/client'
import { useDelete } from '../api/queries'
import { DeleteDialog } from '../components/DeleteDialog'
import { OverdueBadge } from '../components/badges'
import { formatDate, formatTime } from '../lib/format'
import { ActivityForm, type ActivityParent } from './ActivityForm'
import { FollowUpCheckbox } from './FollowUpCheckbox'
import { ActivityIcon } from './types'

/** La chronologie d'un contact ou d'une affaire, déjà triée par le backend. */
export function Timeline({ activities, parent }: { activities: Activity[]; parent: ActivityParent }) {
  const [editing, setEditing] = useState<Activity | 'new'>()
  const [deleting, setDeleting] = useState<Activity>()
  const remove = useDelete('activities')
  return (
    <section className="panel">
      <div className="panel-header">
        <h2>Chronologie</h2>
        <button className="button small" type="button" onClick={() => setEditing('new')}>
          <Plus size={14} aria-hidden />
          Nouvelle activité
        </button>
      </div>
      {activities.length === 0 ? (
        <p className="soft">Aucune activité.</p>
      ) : (
        <ol className="timeline" aria-label="Chronologie">
          {activities.map((activity) => (
            <Entry
              key={activity.id}
              activity={activity}
              // Sur la page d'un contact, préciser de quelle affaire vient l'activité.
              showDeal={'contact_id' in parent}
              onEdit={() => setEditing(activity)}
              onDelete={() => setDeleting(activity)}
            />
          ))}
        </ol>
      )}
      {editing && (
        <ActivityForm
          activity={editing === 'new' ? undefined : editing}
          parent={parent}
          onClose={() => setEditing(undefined)}
        />
      )}
      {deleting && (
        <DeleteDialog
          title="Supprimer cette activité ?"
          consequence="Cette activité sera supprimée."
          successMessage="Activité supprimée."
          id={deleting.id}
          mutation={remove}
          onClose={() => setDeleting(undefined)}
        />
      )}
    </section>
  )
}

function Entry({
  activity,
  showDeal,
  onEdit,
  onDelete,
}: {
  activity: Activity
  showDeal: boolean
  onEdit: () => void
  onDelete: () => void
}) {
  const { deal, follow_up_date: followUp } = activity
  return (
    <li>
      <span className="timeline-icon">
        <ActivityIcon type={activity.type} />
      </span>
      <div className="timeline-body">
        <p className="timeline-text">{activity.description}</p>
        <p className="timeline-meta">
          <span className="num">{formatDate(activity.occurred_at)}</span>
          <span className="num">{formatTime(activity.occurred_at)}</span>
          {showDeal && deal && (
            <Link className="link" to={`/affaires/${deal.id}`}>
              {deal.name}
            </Link>
          )}
        </p>
        {followUp && (
          <p className="timeline-follow-up">
            <FollowUpCheckbox activity={activity} />
            <span>
              {activity.done ? 'Relance faite, prévue le ' : 'Relance le '}
              <span className="num">{formatDate(followUp)}</span>
            </span>
            {activity.is_overdue && <OverdueBadge />}
          </p>
        )}
      </div>
      {activity.type !== 'stage_change' && (
        <div className="timeline-actions">
          <button
            className="icon-button"
            type="button"
            title="Modifier"
            aria-label={`Modifier l'activité : ${activity.description}`}
            onClick={onEdit}
          >
            <Pencil size={15} aria-hidden />
          </button>
          <button
            className="icon-button delete"
            type="button"
            title="Supprimer"
            aria-label={`Supprimer l'activité : ${activity.description}`}
            onClick={onDelete}
          >
            <Trash2 size={15} aria-hidden />
          </button>
        </div>
      )}
    </li>
  )
}
