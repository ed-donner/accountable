import { useState } from 'react'
import { useNavigate } from 'react-router'
import { Plus } from 'lucide-react'
import { useOrganizations } from '../api/hooks'
import type { Organization } from '../api/types'
import { columnHelper, DataTable } from '../components/DataTable'
import { EmptyState } from '../components/EmptyState'
import { Money } from '../components/Money'
import { PageHeader } from '../components/PageHeader'
import { ErrorPanel, PageSkeleton } from '../components/Skeleton'
import { useDelete } from '../components/useDelete'
import { OrganizationFormDialog } from '../forms/OrganizationForm'

const h = columnHelper<Organization>()
const columns = h.columns([
  h.accessor('name', { header: 'Name', cell: (c) => <strong>{c.getValue()}</strong> }),
  h.accessor('industry', { header: 'Industry', cell: (c) => c.getValue() ?? '—' }),
  h.accessor('website', {
    header: 'Website',
    cell: (c) => {
      const url = c.getValue()
      return url ? (
        <a href={url} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()}>
          {url.replace(/^https?:\/\/(www\.)?/, '')}
        </a>
      ) : (
        '—'
      )
    },
  }),
  h.accessor('contact_count', { header: 'Contacts', cell: (c) => <span className="num">{c.getValue()}</span> }),
  h.accessor('deal_count', { header: 'Deals', cell: (c) => <span className="num">{c.getValue()}</span> }),
  h.accessor('open_value', { header: 'Open value', cell: (c) => <Money value={c.getValue() ?? 0} /> }),
])

export function Organizations() {
  const navigate = useNavigate()
  const orgs = useOrganizations()
  const [editing, setEditing] = useState<Organization | null>(null)
  const [adding, setAdding] = useState(false)
  const del = useDelete('organizations')

  return (
    <>
      <PageHeader
        title="Organizations"
        actions={
          <button type="button" className="btn" onClick={() => setAdding(true)}>
            <Plus size={16} aria-hidden /> Add organization
          </button>
        }
      />
      {orgs.isPending ? (
        <PageSkeleton />
      ) : orgs.isError ? (
        <ErrorPanel />
      ) : (
        <DataTable
          data={orgs.data}
          columns={columns}
          noun="organization"
          searchLabel="Search organizations"
          rightAligned={['contact_count', 'deal_count', 'open_value']}
          rowLabel={(o) => o.name}
          onOpen={(o) => navigate(`/organizations/${o.id}`)}
          onEdit={setEditing}
          onDelete={del.ask}
          empty={
            <EmptyState title="No organizations yet.">
              <button type="button" className="link-btn" onClick={() => setAdding(true)}>
                Add the first one.
              </button>
            </EmptyState>
          }
        />
      )}
      <OrganizationFormDialog
        open={adding || !!editing}
        onOpenChange={(o) => !o && (setAdding(false), setEditing(null))}
        organization={editing}
      />
      {del.dialog}
    </>
  )
}
