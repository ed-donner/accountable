import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { api } from '../api/client'
import { useChange } from '../api/hooks'
import type { Organization } from '../api/types'
import { Dialog } from '../components/Dialog'
import { Field, FormFoot } from './Field'
import { organizationSchema } from './schemas'
import { applyServerErrors } from './serverErrors'

const INDUSTRIES = [
  'Construction',
  'Education',
  'Finance',
  'Healthcare',
  'Hospitality',
  'Logistics',
  'Manufacturing',
  'Retail',
  'Software',
]

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  organization?: Organization | null
  onSaved?: (org: Organization) => void
}

export function OrganizationFormDialog({ open, onOpenChange, organization, onSaved }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange} title={organization ? 'Edit organization' : 'Add organization'}>
      {open && (
        <OrganizationFormBody
          organization={organization}
          onDone={(o) => {
            onOpenChange(false)
            onSaved?.(o)
          }}
          onCancel={() => onOpenChange(false)}
        />
      )}
    </Dialog>
  )
}

function OrganizationFormBody({
  organization,
  onDone,
  onCancel,
}: {
  organization?: Organization | null
  onDone: (o: Organization) => void
  onCancel: () => void
}) {
  const form = useForm({
    resolver: zodResolver(organizationSchema),
    defaultValues: {
      name: organization?.name ?? '',
      website: organization?.website ?? '',
      industry: organization?.industry ?? '',
      notes: organization?.notes ?? '',
    },
  })
  const save = useChange(
    (body: unknown) =>
      organization
        ? api.put<Organization>(`/organizations/${organization.id}`, body)
        : api.post<Organization>('/organizations', body),
    { what: 'organization', success: 'Organization saved' },
  )
  const { errors } = form.formState
  const submit = form.handleSubmit((body) =>
    save.mutate(body, { onSuccess: onDone, onError: (e) => applyServerErrors(e, form.setError) }),
  )
  return (
    <form onSubmit={submit} noValidate>
      <Field id="org-name" label="Name" required error={errors.name?.message}>
        <input id="org-name" aria-invalid={!!errors.name} {...form.register('name')} />
      </Field>
      <div className="two">
        <Field id="org-website" label="Website" error={errors.website?.message}>
          <input
            id="org-website"
            placeholder="example.com"
            aria-invalid={!!errors.website}
            {...form.register('website')}
          />
        </Field>
        <Field id="org-industry" label="Industry" error={errors.industry?.message}>
          <input id="org-industry" list="industries" {...form.register('industry')} />
          <datalist id="industries">
            {INDUSTRIES.map((i) => (
              <option key={i} value={i} />
            ))}
          </datalist>
        </Field>
      </div>
      <Field id="org-notes" label="Notes">
        <textarea id="org-notes" {...form.register('notes')} />
      </Field>
      <FormFoot onCancel={onCancel} busy={save.isPending} />
    </form>
  )
}
