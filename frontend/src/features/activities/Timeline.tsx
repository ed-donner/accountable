import { ArrowRightLeft, Mail, Phone, StickyNote } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ApiError, request, useResource } from '../../api'
import { ConfirmDialog, Dialog, Field, SaveActions, useFormSave } from '../../components/Dialog'
import { LoadState } from '../../components/layout'
import { formatDate, formatTime, isoLocalTime, useToday } from '../../dates'
import { activityTypes, ownerPath, type Activity, type ActivityOwner, type ManualType } from './api'

const icons = { Note: StickyNote, Call: Phone, Email: Mail, 'Stage change': ArrowRightLeft }

export function ActivityIcon({ type }: { type: Activity['type'] }) {
  const Icon = icons[type]
  return <span className={`activity-icon icon-${type.split(' ')[0].toLowerCase()}`} aria-hidden="true">
    <Icon size={15} strokeWidth={1.8} />
  </span>
}

function ActivityForm({ path, activity, onClose, onSaved }: {
  path: string; activity?: Activity; onClose: () => void; onSaved: () => void
}) {
  const [type, setType] = useState<ManualType>(activity && activity.type !== 'Stage change' ? activity.type : 'Note')
  const [description, setDescription] = useState(activity?.description ?? '')
  const [initialTime] = useState(() => activity ? new Date(activity.occurred_at) : new Date())
  const [occurred, setOccurred] = useState(() => isoLocalTime(initialTime))
  const [due, setDue] = useState(activity?.follow_up_date ?? '')
  const { busy, error, submit } = useFormSave(onSaved)
  return <Dialog title={activity ? 'Edit activity' : 'Log activity'} onClose={onClose} busy={busy}>
    <form noValidate onSubmit={(event) => void submit(event, () => {
      const localTime = /T\d{2}:\d{2}$/.test(occurred) ? occurred + ':00' : occurred
      const changed = new Date(localTime)
      // A nonexistent wall-clock time can parse successfully after being shifted forward.
      if (Number.isNaN(changed.getTime()) || isoLocalTime(changed) !== localTime.split('.')[0]) {
        throw new ApiError('Check the highlighted fields and try again.', {
          occurred_at: occurred ? 'Choose a time that exists in your local timezone.' : 'Enter the date and time the activity happened.',
        })
      }
      const unchanged = localTime === isoLocalTime(initialTime)
      return request(path + (activity ? '/' + activity.id : ''), activity ? 'PUT' : 'POST', {
        type, description,
        occurred_at: unchanged ? activity?.occurred_at ?? initialTime.toISOString() : changed.toISOString(),
        follow_up_date: due || null,
      })
    })}>
      <fieldset disabled={busy}>
        <Field label="Type" error={error?.fields.type}>
          <select value={type} onChange={(e) => setType(e.target.value as ManualType)}>
            {activityTypes.map((kind) => <option key={kind}>{kind}</option>)}
          </select>
        </Field>
        <Field label="Description" error={error?.fields.description}>
          <textarea autoFocus required value={description} onChange={(e) => setDescription(e.target.value)} />
        </Field>
        <Field label="When it happened" error={error?.fields.occurred_at}>
          <input type="datetime-local" step="1" required value={occurred} onChange={(e) => setOccurred(e.target.value)} />
        </Field>
        <Field label="Follow-up date" error={error?.fields.follow_up_date}>
          <input type="date" value={due} onChange={(e) => setDue(e.target.value)} />
        </Field>
      </fieldset>
      {error && <p role="alert" className="error">{error.message}</p>}
      <SaveActions busy={busy} onClose={onClose} />
    </form>
  </Dialog>
}

export function Timeline({ owner, id }: { owner: ActivityOwner; id: number }) {
  const path = `/${owner}/${id}/activities`
  const resource = useResource<Activity[]>(path)
  const today = useToday()
  const [editing, setEditing] = useState<Activity | 'new'>()
  const [deleting, setDeleting] = useState<Activity>()
  return <section className="panel" aria-label="Activity timeline">
    <div className="panel-head">
      <h2>Activity timeline</h2>
      <button className="primary" onClick={() => setEditing('new')}>Log activity</button>
    </div>
    {!resource.data ? <LoadState error={resource.error} retry={resource.reload} /> : resource.data.length ?
      <ol className="timeline">
        {resource.data.map((activity) => <li key={activity.id}>
          <ActivityIcon type={activity.type} />
          <div className="timeline-content">
            <div className="timeline-meta">
              <strong>{activity.type}</strong>
              <time dateTime={activity.occurred_at}>{formatTime(activity.occurred_at)}</time>
            </div>
            <p>{activity.description}</p>
            {activity.follow_up_date && <div className="follow-up-line">
              Follow-up <time dateTime={activity.follow_up_date}>{formatDate(activity.follow_up_date)}</time>
              <span className={`chip ${!activity.completed && activity.follow_up_date < today ? 'overdue-tag' : ''}`}>
                {activity.completed ? 'Completed' : activity.follow_up_date < today ? 'Overdue' : 'Incomplete'}
              </span>
            </div>}
          </div>
          {activity.type !== 'Stage change' && <div className="row-actions">
            <button className="quiet" aria-label={`Edit activity: ${activity.description}`} onClick={() => setEditing(activity)}>Edit</button>
            <button className="quiet" aria-label={`Delete activity: ${activity.description}`} onClick={() => setDeleting(activity)}>Delete</button>
          </div>}
        </li>)}
      </ol> : <p className="empty">No activities yet. Use Log activity to add the first one.</p>}
    {editing && <ActivityForm path={path} activity={editing === 'new' ? undefined : editing} onClose={() => setEditing(undefined)}
      onSaved={() => { setEditing(undefined); resource.reload() }} />}
    {deleting && <ConfirmDialog title="Delete activity?"
      message={deleting.follow_up_date ? 'This deletes the activity and its follow-up.' : 'This permanently deletes the activity.'}
      onClose={() => setDeleting(undefined)} onSaved={() => { setDeleting(undefined); resource.reload() }}
      destroy={() => request(`${path}/${deleting.id}`, 'DELETE')} />}
  </section>
}

export function NextFollowUp({ organizationId, version }: { organizationId: number; version: number }) {
  return <NextFollowUpPanel key={version} organizationId={organizationId} />
}

function NextFollowUpPanel({ organizationId }: { organizationId: number }) {
  const resource = useResource<Activity | null>(`/organizations/${organizationId}/next-follow-up`)
  const today = useToday()
  const activity = resource.data
  return <section className="panel">
    <div className="panel-head"><h2>Next follow-up</h2></div>
    {activity === undefined ? <LoadState error={resource.error} retry={resource.reload} />
      : activity ? <div className="next-follow-up">
        <ActivityIcon type={activity.type} />
        <div><strong>{activity.description}</strong><br /><Link to={ownerPath(activity)}>{activity.owner_name}</Link></div>
        <time dateTime={activity.follow_up_date!}>{formatDate(activity.follow_up_date!)}</time>
        {activity.follow_up_date! < today && <span className="chip overdue-tag">Overdue</span>}
      </div> : <p className="empty">No incomplete follow-ups for this organization.</p>}
  </section>
}
