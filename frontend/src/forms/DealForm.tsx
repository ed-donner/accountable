import { useState } from 'react'
import { Controller, useForm, useWatch, type UseFormReturn } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import type { z } from 'zod'
import { api } from '../api/client'
import { useChange, useContacts, useMeta, useOrganizations } from '../api/hooks'
import type { Contact, Deal } from '../api/types'
import { Combobox, type Option } from '../components/Combobox'
import { Dialog } from '../components/Dialog'
import { STAGE_IDS, STAGE_LABELS, type StageId } from '../lib/stages'
import { Field, FormFoot } from './Field'
import { dealSchema } from './schemas'
import { applyServerErrors } from './serverErrors'

export interface DealDefaults {
  stage?: StageId
  organization_id?: number | null
  contact_id?: number | null
}

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  deal?: Deal | null
  defaults?: DealDefaults
  /** R74: adding from a board column fixes the stage to that column. */
  fixedStage?: StageId
}

export function DealFormDialog({ open, onOpenChange, deal, defaults, fixedStage }: Props) {
  const title = deal ? 'Edit deal' : fixedStage ? `Add deal in ${STAGE_LABELS[fixedStage]}` : 'Add deal'
  return (
    <Dialog open={open} onOpenChange={onOpenChange} title={title}>
      {open && (
        <DealFormBody deal={deal} defaults={defaults} fixedStage={fixedStage} onDone={() => onOpenChange(false)} />
      )}
    </Dialog>
  )
}

/** R25: an organization narrows the main contacts to its own people, unless "show all" is on. */
export function contactChoices(contacts: Contact[], organizationId: number | null, showAll: boolean): Option[] {
  const list = organizationId && !showAll ? contacts.filter((c) => c.organization_id === organizationId) : contacts
  return list.map((c) => ({ value: c.id, label: c.name, hint: c.organization_name ?? undefined }))
}

/** The form's starting values: the deal being edited, or the defaults for a new one. */
export function dealDefaults(deal?: Deal | null, defaults?: DealDefaults, fixedStage?: StageId) {
  if (deal)
    return {
      name: deal.name,
      organization_id: deal.organization_id,
      contact_id: deal.contact_id,
      stage: deal.stage,
      value: String(deal.value),
      probability: String(deal.probability),
      close_date: deal.close_date ?? '',
    }
  return {
    name: '',
    organization_id: defaults?.organization_id ?? null,
    contact_id: defaults?.contact_id ?? null,
    stage: fixedStage ?? defaults?.stage ?? 'new',
    value: '',
    probability: '',
    close_date: '',
  }
}

type DealFormApi = UseFormReturn<z.input<typeof dealSchema>, unknown, z.output<typeof dealSchema>>

function DealFormBody({
  deal,
  defaults,
  fixedStage,
  onDone,
}: {
  deal?: Deal | null
  defaults?: DealDefaults
  fixedStage?: StageId
  onDone: () => void
}) {
  const meta = useMeta()
  const form = useForm({ resolver: zodResolver(dealSchema), defaultValues: dealDefaults(deal, defaults, fixedStage) })
  const save = useChange(
    (body: unknown) => (deal ? api.put<Deal>(`/deals/${deal.id}`, body) : api.post<Deal>('/deals', body)),
    { what: 'deal', success: 'Deal saved' },
  )
  const { errors } = form.formState
  const stage = useWatch({ control: form.control, name: 'stage' }) as StageId
  const usual = meta.data?.stages.find((s) => s.id === stage)?.probability
  const closed = stage === 'won' || stage === 'lost'

  const submit = form.handleSubmit((body) =>
    save.mutate(body, { onSuccess: onDone, onError: (e) => applyServerErrors(e, form.setError) }),
  )

  return (
    <form onSubmit={submit} noValidate>
      <Field id="deal-name" label="Name" required error={errors.name?.message}>
        <input id="deal-name" aria-invalid={!!errors.name} {...form.register('name')} />
      </Field>
      <DealLinkFields form={form} />
      <div className="two">
        <Field id="deal-stage" label="Stage" required>
          <StageInput form={form} fixedStage={fixedStage} />
        </Field>
        <Field id="deal-value" label="Value (USD)" required error={errors.value?.message}>
          <input
            id="deal-value"
            inputMode="decimal"
            className="mono"
            placeholder="48500"
            aria-invalid={!!errors.value}
            {...form.register('value')}
          />
        </Field>
      </div>
      <div className="two">
        <Field
          id="deal-probability"
          label="Probability of close (%)"
          error={errors.probability?.message}
          hint={usual !== undefined && deal?.stage !== stage ? `Usual for this stage: ${usual}%` : undefined}
        >
          <input
            id="deal-probability"
            inputMode="numeric"
            className="mono"
            placeholder={usual !== undefined ? String(usual) : ''}
            aria-invalid={!!errors.probability}
            {...form.register('probability')}
          />
        </Field>
        <Field id="deal-close" label={closed ? 'Close date' : 'Expected close date'}>
          <input id="deal-close" type="date" {...form.register('close_date')} />
        </Field>
      </div>
      <FormFoot onCancel={onDone} busy={save.isPending} />
    </form>
  )
}

function StageInput({ form, fixedStage }: { form: DealFormApi; fixedStage?: StageId }) {
  if (fixedStage) return <input id="deal-stage" value={STAGE_LABELS[fixedStage]} readOnly aria-readonly />
  return (
    <select id="deal-stage" {...form.register('stage')}>
      {STAGE_IDS.map((s) => (
        <option key={s} value={s}>
          {STAGE_LABELS[s]}
        </option>
      ))}
    </select>
  )
}

/** The organization and main contact, which narrow and fill in each other (R25). */
function DealLinkFields({ form }: { form: DealFormApi }) {
  const orgs = useOrganizations()
  const contacts = useContacts()
  const [showAll, setShowAll] = useState(false)
  const { errors } = form.formState
  const orgId = useWatch({ control: form.control, name: 'organization_id' }) ?? null
  const allContacts = contacts.data ?? []
  const options = contactChoices(allContacts, orgId, showAll)

  const pickContact = (id: number | null) => {
    // Choosing a contact fills in an empty organization with theirs (R25).
    const c = allContacts.find((x) => x.id === id)
    if (c?.organization_id && !form.getValues('organization_id')) form.setValue('organization_id', c.organization_id)
  }

  return (
    <div className="two">
      <Field id="deal-org" label="Organization" error={errors.organization_id?.message}>
        <Controller
          control={form.control}
          name="organization_id"
          render={({ field }) => (
            <Combobox
              id="deal-org"
              value={field.value ?? null}
              onChange={field.onChange}
              options={(orgs.data ?? []).map((o) => ({ value: o.id, label: o.name }))}
              placeholder="Choose an organization"
              noneLabel="No organization"
            />
          )}
        />
      </Field>
      <Field
        id="deal-contact"
        label="Main contact"
        error={errors.contact_id?.message}
        hint={
          orgId ? (
            <button type="button" className="link-btn small" onClick={() => setShowAll((v) => !v)}>
              {showAll ? "Show this organization's contacts" : 'Show all contacts'}
            </button>
          ) : undefined
        }
      >
        <Controller
          control={form.control}
          name="contact_id"
          render={({ field }) => (
            <Combobox
              id="deal-contact"
              value={field.value ?? null}
              onChange={(id) => {
                field.onChange(id)
                pickContact(id)
              }}
              options={options}
              placeholder="Choose a contact"
              noneLabel="No main contact"
            />
          )}
        />
      </Field>
    </div>
  )
}
