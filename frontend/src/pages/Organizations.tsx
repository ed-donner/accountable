import { Plus } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { useOrganizations } from '../api/queries'
import type { Organization } from '../api/types'
import { DataTable, type Column } from '../components/DataTable'
import { PageHeader } from '../components/PageHeader'
import { DeleteOrganization } from '../forms/DeleteDialogs'
import { OrganizationForm } from '../forms/OrganizationForm'
import { money, websiteUrl } from '../lib/format'

const NONE: Organization[] = []

const columns: Column<Organization>[] = [
  {
    id: 'name',
    header: 'Name',
    value: (o) => o.name,
    cell: (o) => (
      <Link className="cell-name" to={`/organizations/${o.id}`}>
        {o.name}
      </Link>
    ),
  },
  { id: 'industry', header: 'Industry', value: (o) => o.industry },
  {
    id: 'website',
    header: 'Website',
    value: (o) => o.website,
    cell: (o) =>
      o.website && (
        <a href={websiteUrl(o.website)} target="_blank" rel="noreferrer">
          {o.website}
        </a>
      ),
  },
  { id: 'contacts', header: 'Contacts', value: (o) => o.contact_count, kind: 'number' },
  { id: 'open_deals', header: 'Open deals', value: (o) => o.open_deal_count, kind: 'number' },
  {
    id: 'open_value',
    header: 'Open value',
    value: (o) => o.open_value,
    cell: (o) => money(o.open_value),
    kind: 'number',
  },
]

export default function Organizations() {
  const { data = NONE, isPending } = useOrganizations()
  const navigate = useNavigate()
  const [form, setForm] = useState<{ organization?: Organization } | null>(null)
  const [deleting, setDeleting] = useState<Organization | null>(null)

  return (
    <>
      <PageHeader title="Organizations" subtitle={isPending ? undefined : `${data.length} organizations`}>
        <button type="button" className="btn" onClick={() => setForm({})}>
          <Plus size={16} /> New organization
        </button>
      </PageHeader>
      {!isPending && (
        <DataTable
          data={data}
          columns={columns}
          noun="organization"
          defaultSort={{ id: 'name' }}
          onOpen={(o) => navigate(`/organizations/${o.id}`)}
          onEdit={(organization) => setForm({ organization })}
          onDelete={setDeleting}
        />
      )}
      {form && <OrganizationForm open onOpenChange={() => setForm(null)} organization={form.organization} />}
      {deleting && <DeleteOrganization organization={deleting} onClose={() => setDeleting(null)} />}
    </>
  )
}
