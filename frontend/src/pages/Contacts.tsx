import { Plus } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { useContacts } from '../api/queries'
import type { Contact } from '../api/types'
import { DataTable, type Column } from '../components/DataTable'
import { PageHeader } from '../components/PageHeader'
import { StatusChip } from '../components/StatusChip'
import { ContactForm } from '../forms/ContactForm'
import { DeleteContact } from '../forms/DeleteDialogs'
import { STATUS, STATUSES, type Status } from '../lib/stages'

const NONE: Contact[] = []

const columns: Column<Contact>[] = [
  {
    id: 'name',
    header: 'Name',
    value: (c) => c.name,
    cell: (c) => (
      <Link className="cell-name" to={`/contacts/${c.id}`}>
        {c.name}
      </Link>
    ),
  },
  {
    id: 'organization',
    header: 'Organization',
    value: (c) => c.organization_name ?? '',
    cell: (c) => c.organization_id && <Link to={`/organizations/${c.organization_id}`}>{c.organization_name}</Link>,
  },
  { id: 'job_title', header: 'Job title', value: (c) => c.job_title },
  { id: 'email', header: 'Email', value: (c) => c.email },
  { id: 'phone', header: 'Phone', value: (c) => c.phone },
  {
    id: 'status',
    header: 'Status',
    value: (c) => STATUS[c.status].label,
    cell: (c) => <StatusChip status={c.status} />,
  },
]

const isStatus = (value: string | null): value is Status => STATUSES.includes(value as Status)

export default function Contacts() {
  const [params, setParams] = useSearchParams()
  const param = params.get('status')
  const status = isStatus(param) ? param : undefined
  const { data, isPending } = useContacts(status)
  const navigate = useNavigate()
  const [form, setForm] = useState<{ contact?: Contact } | null>(null)
  const [deleting, setDeleting] = useState<Contact | null>(null)

  const filters: { key: Status | undefined; label: string }[] = [
    { key: undefined, label: 'All' },
    ...STATUSES.map((s) => ({ key: s, label: STATUS[s].label })),
  ]
  const filter = (
    <div className="segmented" role="radiogroup" aria-label="Filter by status">
      {filters.map(({ key, label }) => (
        <button
          key={label}
          type="button"
          role="radio"
          aria-checked={status === key}
          onClick={() => setParams(key ? { status: key } : {})}
        >
          {label} <span className="mono muted">{data?.counts[key ?? 'all'] ?? ''}</span>
        </button>
      ))}
    </div>
  )

  return (
    <>
      <PageHeader title="Contacts" subtitle={data ? `${data.counts.all} contacts` : undefined}>
        <button type="button" className="btn" onClick={() => setForm({})}>
          <Plus size={16} /> New contact
        </button>
      </PageHeader>
      {!isPending && (
        <DataTable
          data={data?.items ?? NONE}
          columns={columns}
          noun="contact"
          defaultSort={{ id: 'name' }}
          onOpen={(c) => navigate(`/contacts/${c.id}`)}
          onEdit={(contact) => setForm({ contact })}
          onDelete={setDeleting}
          toolbar={filter}
        />
      )}
      {form && <ContactForm open onOpenChange={() => setForm(null)} contact={form.contact} />}
      {deleting && <DeleteContact id={deleting.id} onClose={() => setDeleting(null)} />}
    </>
  )
}
