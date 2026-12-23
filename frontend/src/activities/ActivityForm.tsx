import { toast } from 'sonner'
import type { Activity, ActivityInput } from '../api/client'
import { useSaveActivity } from '../api/queries'
import { FormDialog, changedFields, useRecordForm } from '../components/FormDialog'
import { DateField, SelectField, TextAreaField } from '../components/fields'
import { currentMinute } from '../lib/format'
import { ACTIVITY_TYPES } from './types'

export type ActivityParent = { contact_id: number } | { deal_id: number }

const TYPE_OPTIONS = [
  {
    options: (['note', 'call', 'email'] as const).map((type) => ({
      value: type as string,
      label: ACTIVITY_TYPES[type].label,
    })),
  },
]

export function ActivityForm({
  activity,
  parent,
  onClose,
}: {
  activity?: Activity
  parent: ActivityParent
  onClose: () => void
}) {
  const save = useSaveActivity()
  const defaultValues = {
    type: (activity?.type ?? 'note') as ActivityInput['type'],
    occurred_at: activity?.occurred_at.slice(0, 16) ?? currentMinute(),
    description: activity?.description ?? '',
    follow_up_date: activity?.follow_up_date ?? '',
    done: activity?.done ?? false,
  }
  const record = useRecordForm(defaultValues, async (values, initial) => {
    const { follow_up_date, ...others } = activity ? changedFields(values, initial) : values
    const input: Partial<ActivityInput> = activity ? others : { ...others, ...parent }
    if (follow_up_date !== undefined) input.follow_up_date = follow_up_date || null
    await save.mutateAsync({ id: activity?.id, input })
    toast(activity ? 'Activité modifiée.' : 'Activité ajoutée.')
    onClose()
  })
  const { form } = record
  return (
    <FormDialog title={activity ? "Modifier l'activité" : 'Nouvelle activité'} record={record} onClose={onClose}>
      <SelectField form={form} name="type" label="Type" groups={TYPE_OPTIONS} />
      <DateField form={form} name="occurred_at" label="Date et heure" withTime />
      <TextAreaField form={form} name="description" label="Description" />
      <DateField form={form} name="follow_up_date" label="Date de relance (facultative)" />
      {form.watch('follow_up_date') && (
        <label className="follow-up-done">
          <input type="checkbox" className="checkbox" {...form.register('done')} />
          Relance faite
        </label>
      )}
    </FormDialog>
  )
}
