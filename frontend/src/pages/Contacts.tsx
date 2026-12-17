import { Plus } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { useContacts } from '../api/queries'
import type { Contact } from '../api/types'
import { DataTable, type Column } from '../components/DataTable'
import { PageHeader } from '../components/PageHeader'
import { StatusChip } from '../components/StatusChip'
import { ContactForm } from '../forms/ContactForm'
import { DeleteContact } from '../forms/DeleteDialogs'
import { useT, type Translate } from '../i18n/useT'
import { STATUSES, type Status } from '../lib/stages'

const NONE: Contact[] = []

const makeColumns = (t: Translate): Column<Contact>[] => [
  {
    id: 'name',
    header: t('field.name'),
    value: (c) => c.name,
    cell: (c) => (
      <Link className="cell-name" to={`/contacts/${c.id}`}>
        {c.name}
      </Link>
    ),
  },
  {
    id: 'organization',
    header: t('field.organization_id'),
    value: (c) => c.organization_name ?? '',
    cell: (c) => c.organization_id && <Link to={`/organizations/${c.organization_id}`}>{c.organization_name}</Link>,
  },
  { id: 'job_title', header: t('field.job_title'), value: (c) => c.job_title },
  { id: 'email', header: t('field.email'), value: (c) => c.email },
  { id: 'phone', header: t('field.phone'), value: (c) => c.phone },
  {
    id: 'status',
    header: t('field.status'),
    value: (c) => t(`status.${c.status}`),
    cell: (c) => <StatusChip status={c.status} />,
  },
]

const isStatus = (value: string | null): value is Status => STATUSES.includes(value as Status)

export default function Contacts() {
  const { t } = useT()
  const columns = useMemo(() => makeColumns(t), [t])
  const [params, setParams] = useSearchParams()
  const param = params.get('status')
  const status = isStatus(param) ? param : undefined
  const { data, isPending } = useContacts(status)
  const navigate = useNavigate()
  const [form, setForm] = useState<{ contact?: Contact } | null>(null)
  const [deleting, setDeleting] = useState<Contact | null>(null)

  const filters: { key: Status | undefined; label: string }[] = [
    { key: undefined, label: t('contacts.all') },
    ...STATUSES.map((s) => ({ key: s, label: t(`status.${s}`) })),
  ]
  const filter = (
    <div className="segmented" role="radiogroup" aria-label={t('contacts.filter')}>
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
      <PageHeader
        title={t('page.contacts')}
        subtitle={data ? t('count.contacts', { count: data.counts.all }) : undefined}
      >
        <button type="button" className="btn" onClick={() => setForm({})}>
          <Plus size={16} /> {t('contact.new')}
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
