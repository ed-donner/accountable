import { Plus } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { useDeals } from '../api/queries'
import type { Deal } from '../api/types'
import { DataTable, type Column } from '../components/DataTable'
import { PageHeader } from '../components/PageHeader'
import { StageChip } from '../components/StageChip'
import { DealForm } from '../forms/DealForm'
import { DeleteDeal } from '../forms/DeleteDialogs'
import { formatDate, money } from '../lib/format'
import { STAGE, STAGES } from '../lib/stages'

const NONE: Deal[] = []

export const CloseDate = ({ deal }: { deal: Deal }) => (
  <span className="cell-late">
    {deal.late && <span className="late-chip">Late</span>}
    <span style={deal.late ? { color: 'var(--raspberry-text)', fontWeight: 600 } : undefined}>
      {formatDate(deal.close_date)}
    </span>
  </span>
)

const columns: Column<Deal>[] = [
  {
    id: 'name',
    header: 'Name',
    value: (d) => d.name,
    cell: (d) => (
      <Link className="cell-name" to={`/deals/${d.id}`}>
        {d.name}
      </Link>
    ),
  },
  {
    id: 'organization',
    header: 'Organization',
    value: (d) => d.organization_name,
    cell: (d) => <Link to={`/organizations/${d.organization_id}`}>{d.organization_name}</Link>,
  },
  {
    id: 'contact',
    header: 'Main contact',
    value: (d) => d.contact_name ?? '',
    cell: (d) => d.contact_id && <Link to={`/contacts/${d.contact_id}`}>{d.contact_name}</Link>,
  },
  {
    id: 'stage',
    header: 'Stage',
    value: (d) => STAGE[d.stage].label,
    sortValue: (d) => STAGES.indexOf(d.stage),
    cell: (d) => <StageChip stage={d.stage} />,
  },
  { id: 'value', header: 'Value', value: (d) => d.value, cell: (d) => money(d.value), kind: 'number' },
  {
    id: 'probability',
    header: 'Probability',
    value: (d) => d.probability,
    cell: (d) => `${d.probability}%`,
    kind: 'number',
  },
  {
    id: 'expected',
    header: 'Expected revenue',
    value: (d) => d.expected_revenue,
    cell: (d) => money(d.expected_revenue),
    kind: 'number',
  },
  {
    id: 'close_date',
    header: 'Close date',
    value: (d) => d.close_date,
    cell: (d) => <CloseDate deal={d} />,
    kind: 'date',
  },
]

export default function Deals() {
  const { data = NONE, isPending } = useDeals()
  const navigate = useNavigate()
  const [form, setForm] = useState<{ deal?: Deal } | null>(null)
  const [deleting, setDeleting] = useState<Deal | null>(null)

  return (
    <>
      <PageHeader title="Deals" subtitle={isPending ? undefined : `${data.length} deals`}>
        <button type="button" className="btn" onClick={() => setForm({})}>
          <Plus size={16} /> New deal
        </button>
      </PageHeader>
      {!isPending && (
        <DataTable
          data={data}
          columns={columns}
          noun="deal"
          defaultSort={{ id: 'close_date' }}
          onOpen={(d) => navigate(`/deals/${d.id}`)}
          onEdit={(deal) => setForm({ deal })}
          onDelete={setDeleting}
        />
      )}
      {form && <DealForm open onOpenChange={() => setForm(null)} deal={form.deal} />}
      {deleting && <DeleteDeal id={deleting.id} onClose={() => setDeleting(null)} />}
    </>
  )
}
