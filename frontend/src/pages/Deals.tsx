import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { Plus } from 'lucide-react'
import { useDeals } from '../api/hooks'
import type { Deal } from '../api/types'
import { StageBadge } from '../components/Badge'
import { columnHelper, DataTable } from '../components/DataTable'
import { EmptyState } from '../components/EmptyState'
import { CloseDate } from '../components/LateMarker'
import { Money } from '../components/Money'
import { PageHeader } from '../components/PageHeader'
import { ErrorPanel, PageSkeleton } from '../components/Skeleton'
import { useDelete } from '../components/useDelete'
import { DealFormDialog } from '../forms/DealForm'
import { formatPercent } from '../lib/format'
import { STAGE_IDS, STAGE_LABELS } from '../lib/stages'

const h = columnHelper<Deal>()
const stopping = (e: React.MouseEvent) => e.stopPropagation()
const columns = h.columns([
  h.accessor('name', { header: 'Name', cell: (c) => <strong>{c.getValue()}</strong> }),
  h.accessor('organization_name', {
    header: 'Organization',
    cell: (c) =>
      c.row.original.organization_id ? (
        <Link to={`/organizations/${c.row.original.organization_id}`} onClick={stopping}>
          {c.getValue()}
        </Link>
      ) : (
        '—'
      ),
  }),
  h.accessor('contact_name', {
    header: 'Contact',
    cell: (c) =>
      c.row.original.contact_id ? (
        <Link to={`/contacts/${c.row.original.contact_id}`} onClick={stopping}>
          {c.getValue()}
        </Link>
      ) : (
        '—'
      ),
  }),
  // Sort stages in pipeline order, not alphabetically.
  h.accessor((d) => STAGE_IDS.indexOf(d.stage), {
    id: 'stage',
    header: 'Stage',
    cell: (c) => <StageBadge stage={c.row.original.stage} />,
    meta: { searchText: (d: Deal) => STAGE_LABELS[d.stage] },
  }),
  h.accessor('value', { header: 'Value', cell: (c) => <Money value={c.getValue()} /> }),
  h.accessor('probability', {
    header: 'Probability',
    cell: (c) => <span className="num">{formatPercent(c.getValue())}</span>,
  }),
  h.accessor('expected_value', { header: 'Expected revenue', cell: (c) => <Money value={c.getValue()} /> }),
  h.accessor('close_date', {
    header: 'Close date',
    cell: (c) => <CloseDate date={c.getValue()} late={c.row.original.is_late} />,
  }),
])

export function Deals() {
  const navigate = useNavigate()
  const deals = useDeals()
  const [editing, setEditing] = useState<Deal | null>(null)
  const [adding, setAdding] = useState(false)
  const del = useDelete('deals')

  return (
    <>
      <PageHeader
        title="Deals"
        actions={
          <button type="button" className="btn" onClick={() => setAdding(true)}>
            <Plus size={16} aria-hidden /> Add deal
          </button>
        }
      />
      {deals.isPending ? (
        <PageSkeleton />
      ) : deals.isError ? (
        <ErrorPanel />
      ) : (
        <DataTable
          data={deals.data}
          columns={columns}
          noun="deal"
          searchLabel="Search deals"
          rightAligned={['value', 'probability', 'expected_value']}
          rowLabel={(d) => d.name}
          onOpen={(d) => navigate(`/deals/${d.id}`)}
          onEdit={setEditing}
          onDelete={del.ask}
          empty={
            <EmptyState title="No deals yet.">
              <button type="button" className="link-btn" onClick={() => setAdding(true)}>
                Add the first one.
              </button>
            </EmptyState>
          }
        />
      )}
      <DealFormDialog
        open={adding || !!editing}
        onOpenChange={(o) => !o && (setAdding(false), setEditing(null))}
        deal={editing}
      />
      {del.dialog}
    </>
  )
}
