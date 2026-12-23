import { Plus } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { Timeline } from '../activities/Timeline'
import type { ContactPage as Data } from '../api/client'
import { useContact, useDelete } from '../api/queries'
import { DeleteDialog } from '../components/DeleteDialog'
import { Details } from '../components/Details'
import { EmailLink } from '../components/links'
import { PageHeader } from '../components/PageHeader'
import { RecordActions } from '../components/RecordActions'
import { StatusBadge } from '../components/badges'
import { LinkedDeals } from '../components/linked'
import { QueryView } from '../components/states'
import { useDealForm } from '../deals/DealFormProvider'
import { contactDeletion } from '../lib/deletion'
import { ContactForm } from './ContactForm'

export function ContactPage() {
  const { id = '' } = useParams()
  return <QueryView query={useContact(id)}>{(data) => <Content key={data.id} contact={data} />}</QueryView>
}

function Content({ contact }: { contact: Data }) {
  const [open, setOpen] = useState<'edit' | 'delete'>()
  const remove = useDelete('contacts')
  const navigate = useNavigate()
  const openDealForm = useDealForm()
  const { organization } = contact
  return (
    <>
      <PageHeader
        title={contact.name}
        parent={{ to: '/contacts', label: 'Contacts' }}
        badge={<StatusBadge status={contact.status} />}
      >
        <RecordActions onEdit={() => setOpen('edit')} onDelete={() => setOpen('delete')} />
      </PageHeader>
      <div className="record-grid">
        <Details
          items={[
            {
              label: 'Organisation',
              value: organization && (
                <Link className="link" to={`/organisations/${organization.id}`}>
                  {organization.name}
                </Link>
              ),
            },
            { label: 'Intitulé de poste', value: contact.job_title },
            {
              label: 'E-mail',
              value: contact.email && <EmailLink email={contact.email} />,
            },
            { label: 'Téléphone', value: contact.phone && <span className="num">{contact.phone}</span> },
          ]}
        />
        <div className="stack">
          <section className="panel">
            <div className="panel-header">
              <h2>Affaires</h2>
              <button
                className="button small"
                type="button"
                onClick={() =>
                  openDealForm({ defaults: { contact_id: contact.id, organization_id: organization?.id } })
                }
              >
                <Plus size={14} aria-hidden />
                Nouvelle affaire
              </button>
            </div>
            <LinkedDeals deals={contact.deals} />
          </section>
          <Timeline activities={contact.activities} parent={{ contact_id: contact.id }} />
        </div>
      </div>
      {open === 'edit' && <ContactForm contact={contact} onClose={() => setOpen(undefined)} />}
      {open === 'delete' && (
        <DeleteDialog
          title={`Supprimer ${contact.name} ?`}
          consequence={contactDeletion(contact)}
          successMessage="Contact supprimé."
          id={contact.id}
          mutation={remove}
          onClose={() => setOpen(undefined)}
          onDeleted={() => void navigate('/contacts', { replace: true })}
        />
      )}
    </>
  )
}
