import { Email } from '../components/Email'
import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { Plus } from 'lucide-react'
import { useContacts } from '../api/hooks'
import type { Contact } from '../api/types'
import { StatusBadge } from '../components/Badge'
import { columnHelper, DataTable } from '../components/DataTable'
import { EmptyState } from '../components/EmptyState'
import { PageHeader } from '../components/PageHeader'
import { ErrorPanel, PageSkeleton } from '../components/Skeleton'
import { useDelete } from '../components/useDelete'
import { ContactFormDialog } from '../forms/ContactForm'
import { STATUS_IDS, STATUS_LABELS, type StatusId } from '../lib/stages'

const h = columnHelper<Contact>()
const columns = h.columns([
  h.accessor('name', { header: 'Name', cell: (c) => <strong>{c.getValue()}</strong> }),
  h.accessor('organization_name', {
    header: 'Organization',
    cell: (c) =>
      c.row.original.organization_id ? (
        <Link to={`/organizations/${c.row.original.organization_id}`} onClick={(e) => e.stopPropagation()}>
          {c.getValue()}
        </Link>
      ) : (
        '—'
      ),
  }),
  h.accessor('job_title', { header: 'Job title', cell: (c) => c.getValue() ?? '—' }),
  h.accessor('email', { header: 'Email', cell: (c) => <Email value={c.getValue()} /> }),
  h.accessor('phone', { header: 'Phone', cell: (c) => <span className="num">{c.getValue() ?? '—'}</span> }),
  h.accessor('status', { header: 'Status', cell: (c) => <StatusBadge status={c.getValue()} /> }),
])

export function Contacts() {
  const navigate = useNavigate()
  const contacts = useContacts()
  const [params, setParams] = useSearchParams()
  const status = (params.get('status') as StatusId | null) ?? null
  const [editing, setEditing] = useState<Contact | null>(null)
  const [adding, setAdding] = useState(false)
  const del = useDelete('contacts')

  const all = contacts.data ?? []
  const counts = Object.fromEntries(STATUS_IDS.map((s) => [s, all.filter((c) => c.status === s).length])) as Record<
    StatusId,
    number
  >
  const shown = status ? all.filter((c) => c.status === status) : all

  const setStatus = (s: StatusId | null) =>
    setParams((prev) => {
      const next = new URLSearchParams(prev)
      if (s) next.set('status', s)
      else next.delete('status')
      next.delete('page')
      return next
    })

  // R16: All, Lead, Qualified, Customer, with the count for each.
  const filter = (
    <div className="segmented" role="group" aria-label="Filter by status">
      <button type="button" aria-pressed={status === null} onClick={() => setStatus(null)}>
        All <span className="num muted">{all.length}</span>
      </button>
      {STATUS_IDS.map((s) => (
        <button key={s} type="button" aria-pressed={status === s} onClick={() => setStatus(s)}>
          {STATUS_LABELS[s]} <span className="num muted">{counts[s]}</span>
        </button>
      ))}
    </div>
  )

  return (
    <>
      <PageHeader
        title="Contacts"
        actions={
          <button type="button" className="btn" onClick={() => setAdding(true)}>
            <Plus size={16} aria-hidden /> Add contact
          </button>
        }
      />
      {contacts.isPending ? (
        <PageSkeleton />
      ) : contacts.isError ? (
        <ErrorPanel />
      ) : (
        <DataTable
          data={shown}
          columns={columns}
          noun={status ? STATUS_LABELS[status].toLowerCase() : 'contact'}
          searchLabel="Search contacts"
          toolbar={filter}
          rowLabel={(c) => c.name}
          onOpen={(c) => navigate(`/contacts/${c.id}`)}
          onEdit={setEditing}
          onDelete={del.ask}
          empty={
            <EmptyState title={status ? `No contacts with the ${STATUS_LABELS[status]} status.` : 'No contacts yet.'}>
              <button type="button" className="link-btn" onClick={() => setAdding(true)}>
                Add a contact.
              </button>
            </EmptyState>
          }
        />
      )}
      <ContactFormDialog
        open={adding || !!editing}
        onOpenChange={(o) => !o && (setAdding(false), setEditing(null))}
        contact={editing}
        defaults={{ status: status ?? 'lead' }}
      />
      {del.dialog}
    </>
  )
}
