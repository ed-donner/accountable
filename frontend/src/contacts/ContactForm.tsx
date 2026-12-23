import { toast } from 'sonner'
import type { Contact, ContactInput, ContactStatus } from '../api/client'
import { useOrganizations, useSaveContact } from '../api/queries'
import { FormDialog, changedFields, useRecordForm } from '../components/FormDialog'
import { SelectField, TextField } from '../components/fields'
import { recordOptions, toId, toText } from '../lib/options'
import { STATUSES } from '../lib/stages'

const STATUS_OPTIONS = [{ options: STATUSES.map(({ id, label }) => ({ value: id, label })) }]

export function ContactForm({
  contact,
  defaultOrganizationId,
  onClose,
}: {
  contact?: Contact
  defaultOrganizationId?: number
  onClose: () => void
}) {
  const save = useSaveContact()
  const organizations = useOrganizations()
  const defaultValues = {
    name: contact?.name ?? '',
    job_title: contact?.job_title ?? '',
    email: contact?.email ?? '',
    phone: contact?.phone ?? '',
    organization_id: toText(contact ? contact.organization?.id : defaultOrganizationId),
    status: (contact?.status ?? 'lead') as ContactStatus,
  }
  const record = useRecordForm(defaultValues, async (values, initial) => {
    const { organization_id, ...others } = contact ? changedFields(values, initial) : values
    const input: Partial<ContactInput> = others
    if (organization_id !== undefined) input.organization_id = toId(organization_id)
    await save.mutateAsync({ id: contact?.id, input })
    toast(contact ? 'Contact modifié.' : 'Contact ajouté.')
    onClose()
  })
  const { form } = record
  return (
    <FormDialog title={contact ? 'Modifier le contact' : 'Nouveau contact'} record={record} onClose={onClose}>
      <TextField form={form} name="name" label="Nom" wide required />
      <TextField form={form} name="email" label="E-mail" type="email" />
      <TextField form={form} name="phone" label="Téléphone" type="tel" />
      <TextField form={form} name="job_title" label="Intitulé de poste" />
      <SelectField form={form} name="status" label="Statut" groups={STATUS_OPTIONS} />
      <SelectField
        form={form}
        name="organization_id"
        label="Organisation"
        wide
        noneLabel="Aucune"
        groups={[{ options: recordOptions(organizations.data, contact?.organization) }]}
      />
    </FormDialog>
  )
}
