import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { api } from '../api/client'
import { useChange, useOrganizations } from '../api/hooks'
import type { Contact } from '../api/types'
import { Combobox } from '../components/Combobox'
import { Dialog } from '../components/Dialog'
import { STATUS_IDS, STATUS_LABELS } from '../lib/stages'
import { Field, FormFoot } from './Field'
import { contactSchema } from './schemas'
import { applyServerErrors } from './serverErrors'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  contact?: Contact | null
  defaults?: { organization_id?: number | null; status?: Contact['status'] }
}

export function ContactFormDialog({ open, onOpenChange, contact, defaults }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange} title={contact ? 'Edit contact' : 'Add contact'}>
      {open && <ContactFormBody contact={contact} defaults={defaults} onDone={() => onOpenChange(false)} />}
    </Dialog>
  )
}

/** The form's starting values: the contact being edited, or the defaults for a new one. */
export function contactDefaults(contact?: Contact | null, defaults?: Props['defaults']) {
  if (contact)
    return {
      name: contact.name,
      email: contact.email ?? '',
      phone: contact.phone ?? '',
      job_title: contact.job_title ?? '',
      organization_id: contact.organization_id,
      status: contact.status,
    }
  return {
    name: '',
    email: '',
    phone: '',
    job_title: '',
    organization_id: defaults?.organization_id ?? null,
    status: defaults?.status ?? 'lead',
  }
}

function ContactFormBody({
  contact,
  defaults,
  onDone,
}: {
  contact?: Contact | null
  defaults?: Props['defaults']
  onDone: () => void
}) {
  const orgs = useOrganizations()
  const form = useForm({
    resolver: zodResolver(contactSchema),
    defaultValues: contactDefaults(contact, defaults),
  })
  const save = useChange(
    (body: unknown) =>
      contact ? api.put<Contact>(`/contacts/${contact.id}`, body) : api.post<Contact>('/contacts', body),
    {
      what: 'contact',
      success: 'Contact saved',
    },
  )
  const { errors } = form.formState
  const submit = form.handleSubmit((body) =>
    save.mutate(body, { onSuccess: onDone, onError: (e) => applyServerErrors(e, form.setError) }),
  )
  return (
    <form onSubmit={submit} noValidate>
      <Field id="contact-name" label="Name" required error={errors.name?.message}>
        <input id="contact-name" aria-invalid={!!errors.name} {...form.register('name')} />
      </Field>
      <div className="two">
        <Field id="contact-email" label="Email" error={errors.email?.message}>
          <input id="contact-email" type="email" aria-invalid={!!errors.email} {...form.register('email')} />
        </Field>
        <Field id="contact-phone" label="Phone">
          <input id="contact-phone" type="tel" {...form.register('phone')} />
        </Field>
      </div>
      <div className="two">
        <Field id="contact-title" label="Job title">
          <input id="contact-title" {...form.register('job_title')} />
        </Field>
        <Field id="contact-status" label="Status" required>
          <select id="contact-status" {...form.register('status')}>
            {STATUS_IDS.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABELS[s]}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <Field id="contact-org" label="Organization" error={errors.organization_id?.message}>
        <Controller
          control={form.control}
          name="organization_id"
          render={({ field }) => (
            <Combobox
              id="contact-org"
              value={field.value ?? null}
              onChange={field.onChange}
              options={(orgs.data ?? []).map((o) => ({ value: o.id, label: o.name }))}
              placeholder="Choose an organization"
              noneLabel="No organization"
            />
          )}
        />
      </Field>
      <FormFoot onCancel={onDone} busy={save.isPending} />
    </form>
  )
}
