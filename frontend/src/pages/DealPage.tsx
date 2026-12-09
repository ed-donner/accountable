import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { Pencil, Trash2 } from 'lucide-react'
import { ApiError } from '../api/client'
import { useDeal } from '../api/hooks'
import { StageBadge } from '../components/Badge'
import { EmptyState } from '../components/EmptyState'
import { CloseDate } from '../components/LateMarker'
import { Money } from '../components/Money'
import { PageHeader } from '../components/PageHeader'
import { ErrorPanel, PageSkeleton } from '../components/Skeleton'
import { useDelete } from '../components/useDelete'
import { DealFormDialog } from '../forms/DealForm'
import { formatPercent } from '../lib/format'
import { NotFound } from './NotFound'
import { useRecordId } from './useRecordId'

export function DealPage() {
  const id = useRecordId()
  const navigate = useNavigate()
  const deal = useDeal(id)
  const [editing, setEditing] = useState(false)
  const del = useDelete('deals', () => navigate('/deals'))

  if (deal.isPending) return <PageSkeleton />
  if (deal.error instanceof ApiError && deal.error.status === 404) return <NotFound />
  if (deal.isError) return <ErrorPanel />
  const d = deal.data

  return (
    <>
      <PageHeader
        title={
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            {d.name} <StageBadge stage={d.stage} />
            <Money value={d.value} className="muted" />
          </span>
        }
        crumb={{ to: '/deals', label: 'Deals' }}
        actions={
          <>
            <button type="button" className="btn ghost" onClick={() => setEditing(true)}>
              <Pencil size={16} aria-hidden /> Edit
            </button>
            <button type="button" className="btn ghost" onClick={() => del.ask(d)}>
              <Trash2 size={16} aria-hidden /> Delete
            </button>
          </>
        }
      />
      <div className="detail">
        <section className="panel" aria-labelledby="deal-details">
          <div className="panel-head">
            <h2 id="deal-details">Details</h2>
          </div>
          <dl className="fields">
            <dt>Organization</dt>
            <dd>{d.organization_id ? <Link to={`/organizations/${d.organization_id}`}>{d.organization_name}</Link> : '—'}</dd>
            <dt>Main contact</dt>
            <dd>{d.contact_id ? <Link to={`/contacts/${d.contact_id}`}>{d.contact_name}</Link> : '—'}</dd>
            <dt>Value</dt>
            <dd>
              <Money value={d.value} />
            </dd>
            <dt>Probability</dt>
            <dd className="num">{formatPercent(d.probability)}</dd>
            <dt>Expected revenue</dt>
            <dd>
              <Money value={d.expected_value} />
            </dd>
            <dt>{d.stage === 'won' || d.stage === 'lost' ? 'Close date' : 'Expected close'}</dt>
            <dd>
              <CloseDate date={d.close_date} late={d.is_late} />
            </dd>
          </dl>
        </section>
        <section className="panel" aria-labelledby="deal-timeline">
          <div className="panel-head">
            <h2 id="deal-timeline">Timeline</h2>
          </div>
          <EmptyState title="Timeline coming in the next step." />
        </section>
      </div>
      <DealFormDialog open={editing} onOpenChange={setEditing} deal={d} />
      {del.dialog}
    </>
  )
}
