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
import { useFormat } from '../i18n/useFormat'
import { useT } from '../i18n/useT'
import { CloseDate } from './Deals'
import { NotFound } from './OrganizationDetail'
import './detail.css'

export default function DealDetail() {
  const { t } = useT()
  const { money, percent } = useFormat()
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
        <ChevronLeft size={14} /> {t('page.deals')}
      </Link>
      <PageHeader title={deal.name} subtitle={<StageChip stage={deal.stage} />}>
        <button type="button" className="btn light" onClick={() => setDialog('edit')}>
          <Pencil size={15} /> {t('common.edit')}
        </button>
        <button type="button" className="btn light" onClick={() => setDialog('delete')}>
          <Trash2 size={15} /> {t('common.delete')}
        </button>
        <button type="button" className="btn" onClick={() => setDialog('activity')}>
          <Plus size={16} /> {t('activity.log')}
        </button>
      </PageHeader>
      <p className="added-by-line">
        <AddedBy addedBy={deal.added_by} changedBy={deal.changed_by} />
      </p>
      <div className="detail-grid">
        <section className="panel">
          <h2>{t('detail.details')}</h2>
          <dl className="facts">
            <dt>{t('field.organization_id')}</dt>
            <dd>
              <Link to={`/organizations/${deal.organization_id}`}>{deal.organization_name}</Link>
            </dd>
            <dt>{t('form.mainContact')}</dt>
            <dd>
              {deal.contact_id ? (
                <Link to={`/contacts/${deal.contact_id}`}>{deal.contact_name}</Link>
              ) : (
                t('detail.noMainContact')
              )}
            </dd>
            <dt>{t('field.stage')}</dt>
            <dd>
              <StageChip stage={deal.stage} />
            </dd>
            <dt>{t('field.value')}</dt>
            <dd className="mono">{money(deal.value)}</dd>
            <dt>{t('field.probability')}</dt>
            <dd className="mono">{percent(deal.probability / 100)}</dd>
            <dt>{t('column.expectedRevenue')}</dt>
            <dd className="mono">{money(deal.expected_revenue)}</dd>
            <dt>{t('field.close_date')}</dt>
            <dd className="mono" style={{ display: 'flex' }}>
              <CloseDate deal={deal} />
            </dd>
          </dl>
        </section>
        <section className="panel">
          <div className="panel-head">
            <div>
              <h2>{t('timeline.label')}</h2>
              <p className="sub">{t('detail.dealTimelineSub')}</p>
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
