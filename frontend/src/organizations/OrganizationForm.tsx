import { toast } from 'sonner'
import type { Organization } from '../api/client'
import { useSaveOrganization } from '../api/queries'
import { FormDialog, changedFields, useRecordForm } from '../components/FormDialog'
import { TextAreaField, TextField } from '../components/fields'

export function OrganizationForm({ organization, onClose }: { organization?: Organization; onClose: () => void }) {
  const save = useSaveOrganization()
  const defaultValues = {
    name: organization?.name ?? '',
    website: organization?.website ?? '',
    industry: organization?.industry ?? '',
    notes: organization?.notes ?? '',
  }
  const record = useRecordForm(defaultValues, async (values, initial) => {
    await save.mutateAsync({ id: organization?.id, input: organization ? changedFields(values, initial) : values })
    toast(organization ? 'Organisation modifiée.' : 'Organisation ajoutée.')
    onClose()
  })
  const { form } = record
  return (
    <FormDialog
      title={organization ? "Modifier l'organisation" : 'Nouvelle organisation'}
      record={record}
      onClose={onClose}
    >
      <TextField form={form} name="name" label="Nom" wide required />
      <TextField form={form} name="website" label="Site web" />
      <TextField form={form} name="industry" label="Secteur d'activité" />
      <TextAreaField form={form} name="notes" label="Notes" />
    </FormDialog>
  )
}
