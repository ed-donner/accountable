import { useState } from 'react'
import { useT } from '../i18n/useT'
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
  const { t } = useT()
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
        form.organization_id && c.organization_id === form.organization_id
          ? t('form.thisOrganization')
          : t('form.otherContacts'),
    }))
    .sort((a, b) => (a.group === b.group ? 0 : a.group === t('form.thisOrganization') ? -1 : 1))

  const changeStage = (stage: Stage) => setForm({ ...form, stage, probability: String(STAGE[stage].probability) })

  const submit = () => {
    const next: Errors<Key> = {}
    if (!form.name.trim()) next.name = 'form.nameRequired'
    if (!form.organization_id) next.organization_id = 'form.organizationRequired'
    if (!isWhole(form.value, MAX_VALUE)) next.value = 'form.valueInvalid'
    if (!isWhole(form.probability, 100)) next.probability = 'form.probabilityInvalid'
    if (!form.close_date) next.close_date = 'form.closeDateRequired'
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
      title={deal ? t('deal.edit') : t('deal.new')}
      successMessage={t('deal.saved')}
      onSubmit={submit}
    >
      <Field label={t('field.name')} htmlFor="deal-name" required error={errors.name}>
        <input
          id="deal-name"
          className="input"
          value={form.name}
          onChange={set('name')}
          {...invalid('deal-name', errors.name)}
        />
      </Field>
      <div className="field-row">
        <Field label={t('field.organization_id')} htmlFor="deal-org" required error={errors.organization_id}>
          <Picker
            id="deal-org"
            options={organizations.map((o) => ({ id: o.id, label: o.name }))}
            value={form.organization_id}
            onChange={(id) => setForm({ ...form, organization_id: id })}
            placeholder={t('form.chooseOrganization')}
            invalid={!!errors.organization_id}
          />
        </Field>
        <Field label={t('form.mainContact')} htmlFor="deal-contact">
          <Picker
            id="deal-contact"
            options={contactOptions}
            value={form.contact_id}
            onChange={(id) => setForm({ ...form, contact_id: id })}
            placeholder={t('form.noContact')}
            noneLabel={t('form.noContact')}
          />
        </Field>
      </div>
      <div className="field-row">
        <Field label={t('field.stage')} htmlFor="deal-stage">
          <select
            id="deal-stage"
            className="input"
            value={form.stage}
            onChange={(e) => changeStage(e.target.value as Stage)}
          >
            {STAGES.map((s) => (
              <option key={s} value={s}>
                {t(`stage.${s}`)}
              </option>
            ))}
          </select>
        </Field>
        <Field label={t('form.value')} htmlFor="deal-value" required error={errors.value}>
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
        <Field label={t('form.probability')} htmlFor="deal-probability" error={errors.probability}>
          <input
            id="deal-probability"
            className="input mono"
            inputMode="numeric"
            value={form.probability}
            onChange={set('probability')}
            {...invalid('deal-probability', errors.probability)}
          />
        </Field>
        <Field label={t('field.close_date')} htmlFor="deal-close" required error={errors.close_date}>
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
