import { useState } from 'react'
import { useT } from '../i18n/useT'
import { useOrganizations, useSaveOrganization } from '../api/queries'
import type { Organization, OrganizationIn } from '../api/types'
import { FormDialog } from '../components/FormDialog'
import { Field, invalid, type Errors } from './Field'

type Props = { open: boolean; onOpenChange: (open: boolean) => void; organization?: Organization }

const blank: OrganizationIn = { name: '', website: '', industry: '', notes: '' }

/** Only the fields the API takes, so an edit doesn't send the record's read-only fields. */
const toInput = ({ name, website, industry, notes }: OrganizationIn): OrganizationIn => ({
  name,
  website,
  industry,
  notes,
})

export function OrganizationForm({ open, onOpenChange, organization }: Props) {
  const { t } = useT()
  const [form, setForm] = useState(toInput(organization ?? blank))
  const [errors, setErrors] = useState<Errors<'name'>>({})
  const save = useSaveOrganization()
  const { data: organizations = [] } = useOrganizations()
  const industries = [...new Set(organizations.map((o) => o.industry).filter(Boolean))].sort()
  const set = (field: keyof OrganizationIn) => (e: { target: { value: string } }) =>
    setForm({ ...form, [field]: e.target.value })

  const submit = () => {
    const next: Errors<'name'> = form.name.trim() ? {} : { name: 'form.nameRequired' }
    setErrors(next)
    if (next.name) return false
    return save.mutateAsync({ id: organization?.id, data: form })
  }

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={organization ? t('organization.edit') : t('organization.new')}
      successMessage={t('organization.saved')}
      onSubmit={submit}
    >
      <Field label={t('field.name')} htmlFor="org-name" required error={errors.name}>
        <input
          id="org-name"
          className="input"
          value={form.name}
          onChange={set('name')}
          {...invalid('org-name', errors.name)}
        />
      </Field>
      <div className="field-row">
        <Field label={t('field.website')} htmlFor="org-website">
          <input
            id="org-website"
            className="input"
            value={form.website}
            onChange={set('website')}
            placeholder="example.com"
          />
        </Field>
        <Field label={t('field.industry')} htmlFor="org-industry">
          <input
            id="org-industry"
            className="input"
            list="industries"
            value={form.industry}
            onChange={set('industry')}
          />
          <datalist id="industries">
            {industries.map((i) => (
              <option key={i} value={i} />
            ))}
          </datalist>
        </Field>
      </div>
      <Field label={t('form.notes')} htmlFor="org-notes">
        <textarea id="org-notes" className="input" value={form.notes} onChange={set('notes')} />
      </Field>
    </FormDialog>
  )
}
