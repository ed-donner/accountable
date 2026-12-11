import { useState } from 'react'
import { useContacts, useOrganizations, useSaveDeal } from '../api/queries'
import type { Deal, DealIn } from '../api/types'
import { FormDialog } from '../components/FormDialog'
import { Picker, type PickerOption } from '../components/Picker'
import { toISODate } from '../lib/format'
import { STAGE, STAGES, type Stage } from '../lib/stages'
import { Field, invalid, type Errors } from './Field'

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  deal?: Deal
  defaults?: Partial<Pick<DealIn, 'stage' | 'organization_id' | 'contact_id'>>
}

type FormState = {
  name: string
  organization_id: number | null
  contact_id: number | null
  stage: Stage
  value: string
  probability: string
  close_date: string
}
type Key = 'name' | 'organization_id' | 'value' | 'probability' | 'close_date'

function initial(deal?: Deal, defaults: Props['defaults'] = {}): FormState {
  if (deal) {
    return { ...deal, value: String(deal.value), probability: String(deal.probability) }
  }
  const stage = defaults.stage ?? 'new'
  const close = new Date()
  close.setDate(close.getDate() + 30)
  return {
    name: '',
    organization_id: defaults.organization_id ?? null,
    contact_id: defaults.contact_id ?? null,
    stage,
    value: '',
    probability: String(STAGE[stage].probability),
    close_date: toISODate(close),
  }
}

/** The largest deal value, $1 trillion, as the backend allows. */
const MAX_VALUE = 1_000_000_000_000

const isWhole = (text: string, max = Infinity) => /^\d+$/.test(text.trim()) && Number(text) <= max

export function DealForm({ open, onOpenChange, deal, defaults }: Props) {
  const [form, setForm] = useState<FormState>(() => initial(deal, defaults))
  const [errors, setErrors] = useState<Errors<Key>>({})
  const save = useSaveDeal()
  const { data: organizations = [] } = useOrganizations()
  const { data: contacts } = useContacts()
  const set = (field: keyof FormState) => (e: { target: { value: string } }) =>
    setForm({ ...form, [field]: e.target.value })

  const contactOptions: PickerOption[] = (contacts?.items ?? [])
    .map((c) => ({
      id: c.id,
      label: c.name,
      hint: c.organization_name ?? undefined,
      group:
        form.organization_id && c.organization_id === form.organization_id ? 'This organization' : 'Other contacts',
    }))
    .sort((a, b) => (a.group === b.group ? 0 : a.group === 'This organization' ? -1 : 1))

  const changeStage = (stage: Stage) => setForm({ ...form, stage, probability: String(STAGE[stage].probability) })

  const submit = () => {
    const next: Errors<Key> = {}
    if (!form.name.trim()) next.name = 'Enter a name.'
    if (!form.organization_id) next.organization_id = 'Choose an organization.'
    if (!isWhole(form.value, MAX_VALUE)) next.value = 'Enter a whole number of dollars, from $0 to $1 trillion.'
    if (!isWhole(form.probability, 100)) next.probability = 'Enter a percentage from 0 to 100.'
    if (!form.close_date) next.close_date = 'Choose a close date.'
    setErrors(next)
    if (Object.keys(next).length) return false
    const data: DealIn = {
      name: form.name,
      organization_id: form.organization_id!,
      contact_id: form.contact_id,
      stage: form.stage,
      value: Number(form.value),
      probability: Number(form.probability),
      close_date: form.close_date,
    }
    return save.mutateAsync({ id: deal?.id, data })
  }

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={deal ? 'Edit deal' : 'New deal'}
      successMessage="Deal saved"
      onSubmit={submit}
    >
      <Field label="Name" htmlFor="deal-name" required error={errors.name}>
        <input
          id="deal-name"
          className="input"
          value={form.name}
          onChange={set('name')}
          {...invalid('deal-name', errors.name)}
        />
      </Field>
      <div className="field-row">
        <Field label="Organization" htmlFor="deal-org" required error={errors.organization_id}>
          <Picker
            id="deal-org"
            options={organizations.map((o) => ({ id: o.id, label: o.name }))}
            value={form.organization_id}
            onChange={(id) => setForm({ ...form, organization_id: id })}
            placeholder="Choose an organization"
            invalid={!!errors.organization_id}
          />
        </Field>
        <Field label="Main contact" htmlFor="deal-contact">
          <Picker
            id="deal-contact"
            options={contactOptions}
            value={form.contact_id}
            onChange={(id) => setForm({ ...form, contact_id: id })}
            placeholder="No contact"
            noneLabel="No contact"
          />
        </Field>
      </div>
      <div className="field-row">
        <Field label="Stage" htmlFor="deal-stage">
          <select
            id="deal-stage"
            className="input"
            value={form.stage}
            onChange={(e) => changeStage(e.target.value as Stage)}
          >
            {STAGES.map((s) => (
              <option key={s} value={s}>
                {STAGE[s].label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Value (USD)" htmlFor="deal-value" required error={errors.value}>
          <input
            id="deal-value"
            className="input mono"
            inputMode="numeric"
            value={form.value}
            onChange={set('value')}
            placeholder="0"
            {...invalid('deal-value', errors.value)}
          />
        </Field>
      </div>
      <div className="field-row">
        <Field label="Probability (%)" htmlFor="deal-probability" error={errors.probability}>
          <input
            id="deal-probability"
            className="input mono"
            inputMode="numeric"
            value={form.probability}
            onChange={set('probability')}
            {...invalid('deal-probability', errors.probability)}
          />
        </Field>
        <Field label="Close date" htmlFor="deal-close" required error={errors.close_date}>
          <input
            id="deal-close"
            type="date"
            className="input mono"
            value={form.close_date}
            onChange={set('close_date')}
            {...invalid('deal-close', errors.close_date)}
          />
        </Field>
      </div>
    </FormDialog>
  )
}
