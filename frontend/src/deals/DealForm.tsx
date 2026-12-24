import { toast } from 'sonner'
import type { Contact, Deal, DealInput, DealPage, Stage } from '../api/client'
import { useContacts, useOrganizations, useSaveDeal } from '../api/queries'
import { FormDialog, changedFields, useRecordForm } from '../components/FormDialog'
import { DateField, type OptionGroup, SelectField, TextField } from '../components/fields'
import { formatValueInput, today } from '../lib/format'
import { recordOptions, toId, toText } from '../lib/options'
import { STAGES, closeDateLabel, isOpen, stageInfo } from '../lib/stages'

export interface DealDefaults {
  stage?: Stage
  organization_id?: number
  contact_id?: number
}

export interface DealFormProps {
  deal?: Deal
  defaults?: DealDefaults
  onClose: () => void
  onSaved: (saved: DealPage, before?: Deal) => void
}

const STAGE_OPTIONS = [{ options: STAGES.map(({ id, label }) => ({ value: id, label })) }]

interface Values {
  name: string
  organization_id: string
  contact_id: string
  stage: Stage
  value: string
  probability: string
  close_date: string
}

function initialCloseDate(stage: Stage, deal?: Deal): string {
  if (deal) return deal.close_date ?? ''
  return isOpen(stage) ? '' : today()
}

function initialValues(deal?: Deal, defaults: DealDefaults = {}): Values {
  const stage = deal?.stage ?? defaults.stage ?? 'new'
  return {
    name: deal?.name ?? '',
    organization_id: toText(deal ? deal.organization?.id : defaults.organization_id),
    contact_id: toText(deal ? deal.contact?.id : defaults.contact_id),
    stage,
    value: deal ? formatValueInput(deal.value_cents) : '',
    probability: String(deal?.probability ?? stageInfo(stage).probability),
    close_date: initialCloseDate(stage, deal),
  }
}

/** Les champs à envoyer. À la modification, l'étape emporte la probabilité et la date affichées. */
function toInput(values: Values, initial?: Values): Partial<DealInput> {
  const sent = initial ? changedFields(values, initial) : values
  if (sent.stage) Object.assign(sent, { probability: values.probability, close_date: values.close_date })
  const { organization_id, contact_id, close_date, ...others } = sent
  const input: Partial<DealInput> = others
  if (organization_id !== undefined) input.organization_id = toId(organization_id)
  if (contact_id !== undefined) input.contact_id = toId(contact_id)
  if (close_date !== undefined) input.close_date = close_date || null
  return input
}

/** Les contacts de l'organisation choisie en premier (spec 1.5). */
export function contactGroups(
  contacts: Contact[] = [],
  organizationId: string,
  current?: Deal['contact'],
): OptionGroup[] {
  const isOwn = ({ organization }: Contact) => String(organization?.id) === organizationId
  const own = contacts.filter(isOwn)
  if (own.length === 0) return [{ options: recordOptions(contacts, current) }]
  const others = contacts.filter((contact) => !isOwn(contact))
  return [
    { label: own[0]!.organization!.name, options: recordOptions(own) },
    { label: 'Autres contacts', options: recordOptions(others) },
  ].filter(({ options }) => options.length > 0)
}

export function DealForm({ deal, defaults, onClose, onSaved }: DealFormProps) {
  const save = useSaveDeal()
  const organizations = useOrganizations()
  const contacts = useContacts()
  const record = useRecordForm<Values>(initialValues(deal, defaults), async (values, initial) => {
    const saved = await save.mutateAsync({ id: deal?.id, input: toInput(values, deal && initial) })
    toast(deal ? 'Affaire modifiée.' : 'Affaire ajoutée.')
    onClose()
    onSaved(saved, deal)
  })
  const { form, initial } = record
  const stage = form.watch('stage')

  const changeStage = (value: string) => {
    const next = value as Stage
    form.setValue('stage', next)
    form.clearErrors(['probability', 'close_date'])
    if (next === initial.stage) {
      // Retour à l'étape de départ : rien n'a changé.
      form.setValue('probability', initial.probability)
      form.setValue('close_date', initial.close_date)
      return
    }
    form.setValue('probability', String(stageInfo(next).probability))
    if (!isOpen(next)) form.setValue('close_date', today())
    else if (!isOpen(stage)) form.setValue('close_date', deal ? initial.close_date : '')
  }
  const changeContact = (value: string) => {
    form.setValue('contact_id', value)
    form.clearErrors('contact_id')
    const contact = contacts.data?.find(({ id }) => String(id) === value)
    if (contact?.organization && !form.getValues('organization_id')) {
      form.setValue('organization_id', String(contact.organization.id))
    }
  }

  return (
    <FormDialog title={deal ? "Modifier l'affaire" : 'Nouvelle affaire'} record={record} onClose={onClose}>
      <TextField form={form} name="name" label="Nom" wide required />
      <SelectField
        form={form}
        name="organization_id"
        label="Organisation"
        noneLabel="Aucune"
        groups={[{ options: recordOptions(organizations.data, deal?.organization) }]}
      />
      <SelectField
        form={form}
        name="contact_id"
        label="Contact principal"
        noneLabel="Aucun"
        groups={contactGroups(contacts.data, form.watch('organization_id'), deal?.contact)}
        onChange={changeContact}
      />
      <SelectField form={form} name="stage" label="Étape" groups={STAGE_OPTIONS} onChange={changeStage} />
      <TextField form={form} name="value" label="Valeur" inputMode="decimal" placeholder="0,00" suffix="€" />
      <TextField
        form={form}
        name="probability"
        label="Probabilité"
        inputMode="numeric"
        suffix="%"
        readOnly={!isOpen(stage)}
      />
      <DateField form={form} name="close_date" label={closeDateLabel(stage)} />
    </FormDialog>
  )
}
