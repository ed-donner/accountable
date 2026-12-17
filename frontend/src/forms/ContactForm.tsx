import { useState } from 'react'
import { useT } from '../i18n/useT'
import { useOrganizations, useSaveContact } from '../api/queries'
import type { Contact, ContactIn } from '../api/types'
import { FormDialog } from '../components/FormDialog'
import { Picker } from '../components/Picker'
import { STATUSES, type Status } from '../lib/stages'
import { Field, invalid, type Errors } from './Field'

type Props = { open: boolean; onOpenChange: (open: boolean) => void; contact?: Contact; organizationId?: number }

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/

/** Only the fields the API takes, so an edit doesn't send the record's read-only fields. */
const toInput = ({ name, email, phone, job_title, organization_id, status }: ContactIn): ContactIn => ({
  name,
  email,
  phone,
  job_title,
  organization_id,
  status,
})

export function ContactForm({ open, onOpenChange, contact, organizationId }: Props) {
  const { t } = useT()
  const [form, setForm] = useState(
    toInput(
      contact ?? {
        name: '',
        email: '',
        phone: '',
        job_title: '',
        organization_id: organizationId ?? null,
        status: 'lead',
      },
    ),
  )
  const [errors, setErrors] = useState<Errors<'name' | 'email'>>({})
  const save = useSaveContact()
  const { data: organizations = [] } = useOrganizations()
  const set = (field: keyof ContactIn) => (e: { target: { value: string } }) =>
    setForm({ ...form, [field]: e.target.value })

  const submit = () => {
    const next: Errors<'name' | 'email'> = {}
    if (!form.name.trim()) next.name = 'form.nameRequired'
    if (form.email.trim() && !EMAIL.test(form.email.trim())) next.email = 'form.emailInvalid'
    setErrors(next)
    if (Object.keys(next).length) return false
    return save.mutateAsync({ id: contact?.id, data: form })
  }

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={contact ? t('contact.edit') : t('contact.new')}
      successMessage={t('contact.saved')}
      onSubmit={submit}
    >
      <Field label={t('field.name')} htmlFor="contact-name" required error={errors.name}>
        <input
          id="contact-name"
          className="input"
          value={form.name}
          onChange={set('name')}
          {...invalid('contact-name', errors.name)}
        />
      </Field>
      <div className="field-row">
        <Field label={t('field.email')} htmlFor="contact-email" error={errors.email}>
          <input
            id="contact-email"
            type="email"
            className="input"
            value={form.email}
            onChange={set('email')}
            {...invalid('contact-email', errors.email)}
          />
        </Field>
        <Field label={t('field.phone')} htmlFor="contact-phone">
          <input id="contact-phone" type="tel" className="input" value={form.phone} onChange={set('phone')} />
        </Field>
      </div>
      <div className="field-row">
        <Field label={t('field.job_title')} htmlFor="contact-job">
          <input id="contact-job" className="input" value={form.job_title} onChange={set('job_title')} />
        </Field>
        <Field label={t('field.status')} htmlFor="contact-status">
          <select
            id="contact-status"
            className="input"
            value={form.status}
            onChange={(e) => setForm({ ...form, status: e.target.value as Status })}
          >
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {t(`status.${s}`)}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <Field label={t('field.organization_id')} htmlFor="contact-org">
        <Picker
          id="contact-org"
          options={organizations.map((o) => ({ id: o.id, label: o.name }))}
          value={form.organization_id}
          onChange={(id) => setForm({ ...form, organization_id: id })}
          placeholder={t('form.noOrganization')}
          noneLabel={t('form.noOrganization')}
        />
      </Field>
    </FormDialog>
  )
}
