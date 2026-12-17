import { ChevronLeft, Pencil, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { useContact, useContactTimeline } from '../api/queries'
import { DealList } from '../components/DealList'
import { AddedBy } from '../components/AddedBy'
import { useT } from '../i18n/useT'
import { PageHeader } from '../components/PageHeader'
import { StatusChip } from '../components/StatusChip'
import { Timeline } from '../components/Timeline'
import { ActivityForm } from '../forms/ActivityForm'
import { ContactForm } from '../forms/ContactForm'
import { DealForm } from '../forms/DealForm'
import { DeleteContact } from '../forms/DeleteDialogs'
import { NotFound } from './OrganizationDetail'
import './detail.css'

export default function ContactDetail() {
  const { t } = useT()
  const id = Number(useParams().id)
  const { data: contact, isError } = useContact(id)
  const { data: timeline } = useContactTimeline(id)
  const navigate = useNavigate()
  const [dialog, setDialog] = useState<'edit' | 'delete' | 'activity' | 'deal' | null>(null)
  const close = () => setDialog(null)

  if (isError) return <NotFound what="contact" to="/contacts" />
  if (!contact) return null

  return (
    <>
      <Link to="/contacts" className="back">
        <ChevronLeft size={14} /> {t('page.contacts')}
      </Link>
      <PageHeader title={contact.name} subtitle={<StatusChip status={contact.status} />}>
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
        <AddedBy addedBy={contact.added_by} changedBy={contact.changed_by} />
      </p>
      <div className="detail-grid">
        <div className="detail-stack">
          <section className="panel">
            <h2>{t('detail.details')}</h2>
            <dl className="facts">
              <dt>{t('field.organization_id')}</dt>
              <dd>
                {contact.organization_id ? (
                  <Link to={`/organizations/${contact.organization_id}`}>{contact.organization_name}</Link>
                ) : (
                  t('form.noOrganization')
                )}
              </dd>
              <dt>{t('field.job_title')}</dt>
              <dd>{contact.job_title || '–'}</dd>
              <dt>{t('field.email')}</dt>
              <dd>{contact.email ? <a href={`mailto:${contact.email}`}>{contact.email}</a> : '–'}</dd>
              <dt>{t('field.phone')}</dt>
              <dd className="mono">{contact.phone || '–'}</dd>
            </dl>
          </section>
          <section className="panel">
            <div className="panel-head">
              <h2>{t('page.deals')}</h2>
              <button type="button" className="btn light small" onClick={() => setDialog('deal')}>
                <Plus size={14} /> {t('deal.new')}
              </button>
            </div>
            <DealList deals={contact.deals} />
          </section>
        </div>
        <section className="panel">
          <div className="panel-head">
            <div>
              <h2>{t('timeline.label')}</h2>
              <p className="sub">{t('detail.contactTimelineSub')}</p>
            </div>
          </div>
          {timeline && <Timeline entries={timeline} showDeal />}
        </section>
      </div>
      {dialog === 'edit' && <ContactForm open onOpenChange={close} contact={contact} />}
      {dialog === 'activity' && <ActivityForm open onOpenChange={close} on={{ contact_id: contact.id }} />}
      {dialog === 'deal' && (
        <DealForm
          open
          onOpenChange={close}
          defaults={{ organization_id: contact.organization_id ?? undefined, contact_id: contact.id }}
        />
      )}
      {dialog === 'delete' && <DeleteContact id={contact.id} onClose={close} onDeleted={() => navigate('/contacts')} />}
    </>
  )
}
