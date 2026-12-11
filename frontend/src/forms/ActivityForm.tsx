import { useRef, useState } from 'react'
import { useSaveActivity } from '../api/queries'
import type { TimelineEntry } from '../api/types'
import { FormDialog } from '../components/FormDialog'
import { TypeIcon } from '../components/TypeIcon'
import { toISODateTime } from '../lib/format'
import { ACTIVITY_LABEL, ACTIVITY_TYPES, type ActivityType } from '../lib/stages'
import { Field, invalid, type Errors } from './Field'

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** The record a new activity is logged on. */
  on?: { contact_id: number } | { deal_id: number }
  activity?: TimelineEntry
}

/** Logs or edits a note, call or email, with an optional follow-up date. */
export function ActivityForm({ open, onOpenChange, on, activity }: Props) {
  const [type, setType] = useState<ActivityType>(activity?.type ?? 'call')
  const [description, setDescription] = useState(activity?.description ?? '')
  const [happenedAt, setHappenedAt] = useState(activity ? activity.at.slice(0, 16) : toISODateTime(new Date()))
  const [followUp, setFollowUp] = useState(activity?.follow_up_date ?? '')
  const [done, setDone] = useState(activity?.done ?? false)
  const [errors, setErrors] = useState<Errors<'description' | 'happened_at'>>({})
  const save = useSaveActivity()
  const descriptionRef = useRef<HTMLTextAreaElement>(null)

  const submit = () => {
    const next: Errors<'description' | 'happened_at'> = {}
    if (!description.trim()) next.description = 'Enter a description.'
    if (!happenedAt) next.happened_at = 'Choose when it happened.'
    setErrors(next)
    if (Object.keys(next).length) return false
    const data = {
      type,
      description,
      happened_at: happenedAt,
      follow_up_date: followUp || null,
      done: followUp ? done : false,
    }
    return save.mutateAsync({ id: activity?.id, data: activity ? data : { ...data, ...on } })
  }

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={activity ? 'Edit activity' : 'Log activity'}
      successMessage="Activity saved"
      onSubmit={submit}
      initialFocus={descriptionRef}
    >
      <div className="field">
        <span className="label" id="activity-type">
          Type
        </span>
        <div className="segmented" role="radiogroup" aria-labelledby="activity-type">
          {ACTIVITY_TYPES.map((t) => (
            <button key={t} type="button" role="radio" aria-checked={type === t} onClick={() => setType(t)}>
              <TypeIcon type={t} />
              {ACTIVITY_LABEL[t]}
            </button>
          ))}
        </div>
      </div>
      <Field label="Description" htmlFor="activity-description" required error={errors.description}>
        <textarea
          id="activity-description"
          ref={descriptionRef}
          className="input"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          {...invalid('activity-description', errors.description)}
        />
      </Field>
      <div className="field-row">
        <Field label="Happened at" htmlFor="activity-at" required error={errors.happened_at}>
          <input
            id="activity-at"
            type="datetime-local"
            className="input mono"
            value={happenedAt}
            onChange={(e) => setHappenedAt(e.target.value)}
          />
        </Field>
        <Field label="Follow-up date" htmlFor="activity-follow-up">
          <input
            id="activity-follow-up"
            type="date"
            className="input mono"
            value={followUp}
            onChange={(e) => setFollowUp(e.target.value)}
          />
        </Field>
      </div>
      {activity && followUp && (
        <label className="check-row">
          <input type="checkbox" checked={done} onChange={(e) => setDone(e.target.checked)} /> Follow-up done
        </label>
      )}
    </FormDialog>
  )
}
