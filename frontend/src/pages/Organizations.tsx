import { Plus } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { useOrganizations } from '../api/queries'
import type { Organization } from '../api/types'
import { DataTable, type Column } from '../components/DataTable'
import { PageHeader } from '../components/PageHeader'
import { DeleteOrganization } from '../forms/DeleteDialogs'
import { OrganizationForm } from '../forms/OrganizationForm'
import { useFormat } from '../i18n/useFormat'
import { useT, type Translate } from '../i18n/useT'
import { websiteUrl, type Format } from '../lib/format'

const NONE: Organization[] = []

const makeColumns = (t: Translate, { money }: Format): Column<Organization>[] => [
  {
    id: 'name',
    header: t('field.name'),
    value: (o) => o.name,
    cell: (o) => (
      <Link className="cell-name" to={`/organizations/${o.id}`}>
        {o.name}
      </Link>
    ),
  },
  { id: 'industry', header: t('field.industry'), value: (o) => o.industry },
  {
    id: 'website',
    header: t('field.website'),
    value: (o) => o.website,
    cell: (o) =>
      o.website && (
        <a href={websiteUrl(o.website)} target="_blank" rel="noreferrer">
          {o.website}
        </a>
      ),
  },
  { id: 'contacts', header: t('column.contacts'), value: (o) => o.contact_count, kind: 'number' },
  { id: 'open_deals', header: t('column.openDeals'), value: (o) => o.open_deal_count, kind: 'number' },
  {
    id: 'open_value',
    header: t('column.openValue'),
    value: (o) => o.open_value,
    cell: (o) => money(o.open_value),
    kind: 'number',
  },
]

export default function Organizations() {
  const { t } = useT()
  const format = useFormat()
  const columns = useMemo(() => makeColumns(t, format), [t, format])
  const { data = NONE, isPending } = useOrganizations()
  const navigate = useNavigate()
  const [form, setForm] = useState<{ organization?: Organization } | null>(null)
  const [deleting, setDeleting] = useState<Organization | null>(null)

  return (
    <>
      <PageHeader
        title={t('page.organizations')}
        subtitle={isPending ? undefined : t('count.organizations', { count: data.length })}
      >
        <button type="button" className="btn" onClick={() => setForm({})}>
          <Plus size={16} /> {t('organization.new')}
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
