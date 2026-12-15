import { ChevronLeft, Pencil, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { useDeal, useDealTimeline } from '../api/queries'
import { AddedBy } from '../components/AddedBy'
import { PageHeader } from '../components/PageHeader'
import { StageChip } from '../components/StageChip'
import { Timeline } from '../components/Timeline'
import { ActivityForm } from '../forms/ActivityForm'
import { DealForm } from '../forms/DealForm'
import { DeleteDeal } from '../forms/DeleteDialogs'
import { money } from '../lib/format'
import { CloseDate } from './Deals'
import { NotFound } from './OrganizationDetail'
import './detail.css'

export default function DealDetail() {
  const id = Number(useParams().id)
  const { data: deal, isError } = useDeal(id)
  const { data: timeline } = useDealTimeline(id)
  const navigate = useNavigate()
  const [dialog, setDialog] = useState<'edit' | 'delete' | 'activity' | null>(null)
  const close = () => setDialog(null)

  if (isError) return <NotFound what="deal" to="/deals" />
  if (!deal) return null

  return (
    <>
      <Link to="/deals" className="back">
        <ChevronLeft size={14} /> Deals
      </Link>
      <PageHeader title={deal.name} subtitle={<StageChip stage={deal.stage} />}>
        <button type="button" className="btn light" onClick={() => setDialog('edit')}>
          <Pencil size={15} /> Edit
        </button>
        <button type="button" className="btn light" onClick={() => setDialog('delete')}>
          <Trash2 size={15} /> Delete
        </button>
        <button type="button" className="btn" onClick={() => setDialog('activity')}>
          <Plus size={16} /> Log activity
        </button>
      </PageHeader>
      <p className="added-by-line">
        <AddedBy addedBy={deal.added_by} changedBy={deal.changed_by} />
      </p>
      <div className="detail-grid">
        <section className="panel">
          <h2>Details</h2>
          <dl className="facts">
            <dt>Organization</dt>
            <dd>
              <Link to={`/organizations/${deal.organization_id}`}>{deal.organization_name}</Link>
            </dd>
            <dt>Main contact</dt>
            <dd>
              {deal.contact_id ? (
                <Link to={`/contacts/${deal.contact_id}`}>{deal.contact_name}</Link>
              ) : (
                'No main contact'
              )}
            </dd>
            <dt>Stage</dt>
            <dd>
              <StageChip stage={deal.stage} />
            </dd>
            <dt>Value</dt>
            <dd className="mono">{money(deal.value)}</dd>
            <dt>Probability</dt>
            <dd className="mono">{deal.probability}%</dd>
            <dt>Expected revenue</dt>
            <dd className="mono">{money(deal.expected_revenue)}</dd>
            <dt>Close date</dt>
            <dd className="mono" style={{ display: 'flex' }}>
              <CloseDate deal={deal} />
            </dd>
          </dl>
        </section>
        <section className="panel">
          <div className="panel-head">
            <div>
              <h2>Timeline</h2>
              <p className="sub">Activities and stage changes, newest first</p>
            </div>
          </div>
          {timeline && <Timeline entries={timeline} />}
        </section>
      </div>
      {dialog === 'edit' && <DealForm open onOpenChange={close} deal={deal} />}
      {dialog === 'activity' && <ActivityForm open onOpenChange={close} on={{ deal_id: deal.id }} />}
      {dialog === 'delete' && <DeleteDeal id={deal.id} onClose={close} onDeleted={() => navigate('/deals')} />}
    </>
  )
}
