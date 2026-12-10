import { format } from 'date-fns'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { api } from '../api/client'
import { useChange } from '../api/hooks'
import type { Activity } from '../api/types'
import { Field, FormFoot } from '../forms/Field'
import { activitySchema } from '../forms/schemas'
import { applyServerErrors } from '../forms/serverErrors'
import { Dialog } from './Dialog'

const TYPE_LABEL = { note: 'Note', call: 'Call', email: 'Email' } as const

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Where it's logged from: a deal also links its main contact, on the server (R51). */
  link: { contact_id?: number; deal_id?: number }
  activity?: Activity | null
}

export function ActivityFormDialog({ open, onOpenChange, link, activity }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange} title={activity ? 'Edit activity' : 'Log activity'}>
      {open && <ActivityFormBody link={link} activity={activity} onDone={() => onOpenChange(false)} />}
    </Dialog>
  )
}

export function ActivityFormBody({
  link,
  activity,
  onDone,
}: {
  link: Props['link']
  activity?: Activity | null
  onDone: () => void
}) {
  const form = useForm({
    resolver: zodResolver(activitySchema),
    defaultValues: {
      type: (activity?.type as 'note' | 'call' | 'email') ?? 'call',
      description: activity?.description ?? '',
      occurred_at: (activity?.occurred_at ?? format(new Date(), "yyyy-MM-dd'T'HH:mm")).slice(0, 16),
      follow_up_date: activity?.follow_up_date ?? '',
    },
  })
  const save = useChange(
    (body: Record<string, unknown>) =>
      activity
        ? api.put<Activity>(`/activities/${activity.id}`, { ...body, done: activity.done })
        : api.post<Activity>('/activities', { ...body, ...link }),
    { what: 'activity', success: activity ? 'Activity saved' : 'Activity logged' },
  )
  const { errors } = form.formState
  const submit = form.handleSubmit((body) =>
    save.mutate(body, { onSuccess: onDone, onError: (e) => applyServerErrors(e, form.setError) }),
  )
  return (
    <form onSubmit={submit} noValidate>
      <div className="field">
        <span id="activity-type-label">Type</span>
        <div className="segmented" role="radiogroup" aria-labelledby="activity-type-label">
          {(['call', 'email', 'note'] as const).map((t) => (
            <label key={t} style={{ cursor: 'pointer' }}>
              <input type="radio" value={t} className="sr-only" {...form.register('type')} />
              <span className="seg-option">{TYPE_LABEL[t]}</span>
            </label>
          ))}
        </div>
      </div>
      <Field id="activity-description" label="What happened" required error={errors.description?.message}>
        <textarea id="activity-description" aria-invalid={!!errors.description} {...form.register('description')} />
      </Field>
      <div className="two">
        <Field id="activity-when" label="When" required error={errors.occurred_at?.message}>
          <input id="activity-when" type="datetime-local" {...form.register('occurred_at')} />
        </Field>
        <Field id="activity-follow-up" label="Follow-up date" hint="Shows on the dashboard until it's done.">
          <input id="activity-follow-up" type="date" {...form.register('follow_up_date')} />
        </Field>
      </div>
      <FormFoot onCancel={onDone} busy={save.isPending} label={activity ? 'Save' : 'Log activity'} />
    </form>
  )
}
