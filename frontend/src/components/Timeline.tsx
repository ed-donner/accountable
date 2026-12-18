import { Pencil, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { useDeleteActivity, useSaveActivity } from '../api/queries'
import type { TimelineEntry } from '../api/types'
import { AddedBy } from './AddedBy'
import { ActivityForm } from '../forms/ActivityForm'
import { activityMessage } from '../forms/deleteMessages'
import { fill } from '../i18n/fill'
import { useFormat } from '../i18n/useFormat'
import { useT } from '../i18n/useT'
import { ConfirmDialog } from './ConfirmDialog'
import { StageChip } from './StageChip'
import { TypeIcon } from './TypeIcon'
import './Timeline.css'

type Props = { entries: TimelineEntry[]; showDeal?: boolean }

/** Activities and stage changes, newest first. Activities can be marked done, edited and deleted. */
export function Timeline({ entries, showDeal }: Props) {
  const { t } = useT()
  const { formatDateTime } = useFormat()
  const [editing, setEditing] = useState<TimelineEntry | null>(null)
  const [deleting, setDeleting] = useState<TimelineEntry | null>(null)
  const remove = useDeleteActivity()

  if (entries.length === 0) {
    return (
      <div className="empty">
        <p className="serif">{t('timeline.emptyTitle')}</p>
        <p>{t('timeline.emptyHint')}</p>
      </div>
    )
  }

  return (
    <>
      <ol className="timeline" aria-label={t('timeline.label')}>
        {entries.map((entry) =>
          entry.kind === 'activity' ? (
            <ActivityEntry
              key={`a${entry.id}`}
              entry={entry}
              showDeal={showDeal}
              onEdit={() => setEditing(entry)}
              onDelete={() => setDeleting(entry)}
            />
          ) : (
            <li key={`s${entry.id}`} className="tl-entry">
              <span className="tl-icon">
                <TypeIcon type="stage" />
              </span>
              <div className="tl-body">
                <div className="tl-stage">
                  {fill(t('timeline.moved'), {
                    from: <StageChip stage={entry.from_stage!} />,
                    to: <StageChip stage={entry.to_stage!} />,
                  })}
                </div>
                <div className="tl-meta">
                  <span className="mono">{formatDateTime(entry.at)}</span>
                  {showDeal && entry.deal && <Link to={`/deals/${entry.deal.id}`}>{entry.deal.name}</Link>}
                </div>
              </div>
            </li>
          ),
        )}
      </ol>
      {editing && <ActivityForm open onOpenChange={() => setEditing(null)} activity={editing} />}
      {deleting && (
        <ConfirmDialog
          open
          onOpenChange={() => setDeleting(null)}
          title={t('activity.deleteTitle')}
          message={activityMessage(t, deleting.type!).message}
          successMessage={t('activity.deleted')}
          onConfirm={() => remove.mutateAsync(deleting.id)}
        />
      )}
    </>
  )
}

type EntryProps = { entry: TimelineEntry; showDeal?: boolean; onEdit: () => void; onDelete: () => void }

function ActivityEntry({ entry, showDeal, onEdit, onDelete }: EntryProps) {
  const { t } = useT()
  const { formatDate, formatDateTime } = useFormat()
  const save = useSaveActivity()
  const tone = entry.done ? 'done' : (entry.follow_up_state ?? '')
  return (
    <li className="tl-entry">
      <span className="tl-icon">
        <TypeIcon type={entry.type!} />
      </span>
      <div className="tl-body">
        <p className="tl-text">{entry.description}</p>
        <div className="tl-meta">
          <span className="mono">{formatDateTime(entry.at)}</span>
          <AddedBy addedBy={entry.added_by!} changedBy={entry.changed_by} />
          {showDeal && entry.deal && <Link to={`/deals/${entry.deal.id}`}>{entry.deal.name}</Link>}
        </div>
        {entry.follow_up_date && (
          <label className={`tl-follow-up ${tone}`}>
            <input
              type="checkbox"
              checked={entry.done}
              onChange={(e) => save.mutate({ id: entry.id, data: { done: e.target.checked } })}
              aria-label={t('timeline.followUpDone', { description: entry.description ?? '' })}
            />
            {fill(t('timeline.followUp'), { date: <span className="mono">{formatDate(entry.follow_up_date)}</span> })}
            {entry.done && <span className="muted">· {t('timeline.done')}</span>}
            {!entry.done && entry.follow_up_state === 'overdue' && (
              <span className="late-chip">{t('timeline.overdue')}</span>
            )}
          </label>
        )}
      </div>
      <div className="tl-actions">
        <button type="button" className="icon-btn" aria-label={t('activity.editTitle')} onClick={onEdit}>
          <Pencil size={15} />
        </button>
        <button type="button" className="icon-btn" aria-label={t('activity.deleteTitle')} onClick={onDelete}>
          <Trash2 size={15} />
        </button>
      </div>
    </li>
  )
}
