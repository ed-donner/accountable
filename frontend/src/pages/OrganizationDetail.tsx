import { ChevronLeft, Pencil, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { useOrganization } from '../api/queries'
import { DealList } from '../components/DealList'
import { AddedBy } from '../components/AddedBy'
import { PageHeader } from '../components/PageHeader'
import { StatusChip } from '../components/StatusChip'
import { ContactForm } from '../forms/ContactForm'
import { DealForm } from '../forms/DealForm'
import { DeleteOrganization } from '../forms/DeleteDialogs'
import { OrganizationForm } from '../forms/OrganizationForm'
import { money, websiteUrl } from '../lib/format'
import './detail.css'

export default function OrganizationDetail() {
  const id = Number(useParams().id)
  const { data: org, isError } = useOrganization(id)
  const navigate = useNavigate()
  const [dialog, setDialog] = useState<'edit' | 'delete' | 'contact' | 'deal' | null>(null)
  const close = () => setDialog(null)

  if (isError) return <NotFound what="organization" to="/organizations" />
  if (!org) return null

  return (
    <>
      <Link to="/organizations" className="back">
        <ChevronLeft size={14} /> Organizations
      </Link>
      <PageHeader title={org.name} subtitle={org.industry || undefined}>
        <button type="button" className="btn light" onClick={() => setDialog('edit')}>
          <Pencil size={15} /> Edit
        </button>
        <button type="button" className="btn light" onClick={() => setDialog('delete')}>
          <Trash2 size={15} /> Delete
        </button>
      </PageHeader>
      <p className="added-by-line">
        <AddedBy addedBy={org.added_by} changedBy={org.changed_by} />
      </p>
      <div className="detail-grid">
        <section className="panel">
          <h2>Details</h2>
          <dl className="facts">
            <dt>Website</dt>
            <dd>
              {org.website ? (
                <a href={websiteUrl(org.website)} target="_blank" rel="noreferrer">
                  {org.website}
                </a>
              ) : (
                '–'
              )}
            </dd>
            <dt>Industry</dt>
            <dd>{org.industry || '–'}</dd>
            <dt>Open deals</dt>
            <dd className="mono">{org.open_deal_count}</dd>
            <dt>Open value</dt>
            <dd className="mono">{money(org.open_value)}</dd>
          </dl>
          {org.notes && <p className="notes">{org.notes}</p>}
        </section>
        <div className="detail-stack">
          <section className="panel">
            <div className="panel-head">
              <h2>Contacts</h2>
              <button type="button" className="btn light small" onClick={() => setDialog('contact')}>
                <Plus size={14} /> New contact
              </button>
            </div>
            {org.contacts.length === 0 ? (
              <p className="panel-empty">No contacts yet.</p>
            ) : (
              <table className="small-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Job title</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {org.contacts.map((c) => (
                    <tr
                      key={c.id}
                      className="clickable"
                      style={{ cursor: 'pointer' }}
                      onClick={() => navigate(`/contacts/${c.id}`)}
                    >
                      <td className="cell-name">
                        <Link to={`/contacts/${c.id}`} style={{ color: 'inherit' }}>
                          {c.name}
                        </Link>
                      </td>
                      <td>{c.job_title}</td>
                      <td>
                        <StatusChip status={c.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
          <section className="panel">
            <div className="panel-head">
              <h2>Deals</h2>
              <button type="button" className="btn light small" onClick={() => setDialog('deal')}>
                <Plus size={14} /> New deal
              </button>
            </div>
            <DealList deals={org.deals} />
          </section>
        </div>
      </div>
      {dialog === 'edit' && <OrganizationForm open onOpenChange={close} organization={org} />}
      {dialog === 'contact' && <ContactForm open onOpenChange={close} organizationId={org.id} />}
      {dialog === 'deal' && <DealForm open onOpenChange={close} defaults={{ organization_id: org.id }} />}
      {dialog === 'delete' && (
        <DeleteOrganization organization={org} onClose={close} onDeleted={() => navigate('/organizations')} />
      )}
    </>
  )
}

export function NotFound({ what, to }: { what: string; to: string }) {
  return (
    <div className="panel empty">
      <p className="serif">This {what} doesn’t exist</p>
      <p>
        It may have been deleted. <Link to={to}>Back to the list</Link>
      </p>
    </div>
  )
}
