import { Plus } from 'lucide-react'
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import type { OrganizationPage as Data } from '../api/client'
import { useDelete, useOrganization } from '../api/queries'
import { DeleteDialog } from '../components/DeleteDialog'
import { Details } from '../components/Details'
import { PageHeader } from '../components/PageHeader'
import { RecordActions } from '../components/RecordActions'
import { WebsiteLink } from '../components/links'
import { LinkedContacts, LinkedDeals } from '../components/linked'
import { QueryView } from '../components/states'
import { ContactForm } from '../contacts/ContactForm'
import { useDealForm } from '../deals/DealFormProvider'
import { organizationDeletion } from '../lib/deletion'
import { OrganizationForm } from './OrganizationForm'

export function OrganizationPage() {
  const { id = '' } = useParams()
  return <QueryView query={useOrganization(id)}>{(data) => <Content key={data.id} organization={data} />}</QueryView>
}

function Content({ organization }: { organization: Data }) {
  const [open, setOpen] = useState<'edit' | 'delete' | 'contact'>()
  const remove = useDelete('organizations')
  const navigate = useNavigate()
  const openDealForm = useDealForm()
  const close = () => setOpen(undefined)
  return (
    <>
      <PageHeader title={organization.name} parent={{ to: '/organisations', label: 'Organisations' }}>
        <RecordActions onEdit={() => setOpen('edit')} onDelete={() => setOpen('delete')} />
      </PageHeader>
      <div className="record-grid">
        <Details
          items={[
            { label: 'Site web', value: organization.website && <WebsiteLink url={organization.website} /> },
            { label: "Secteur d'activité", value: organization.industry },
            { label: 'Notes', value: organization.notes, className: 'multiline' },
          ]}
        />
        <div className="stack">
          <section className="panel">
            <div className="panel-header">
              <h2>Contacts</h2>
              <button className="button small" type="button" onClick={() => setOpen('contact')}>
                <Plus size={14} aria-hidden />
                Nouveau contact
              </button>
            </div>
            <LinkedContacts contacts={organization.contacts} />
          </section>
          <section className="panel">
            <div className="panel-header">
              <h2>Affaires</h2>
              <button
                className="button small"
                type="button"
                onClick={() => openDealForm({ defaults: { organization_id: organization.id } })}
              >
                <Plus size={14} aria-hidden />
                Nouvelle affaire
              </button>
            </div>
            <LinkedDeals deals={organization.deals} />
          </section>
        </div>
      </div>
      {open === 'edit' && <OrganizationForm organization={organization} onClose={close} />}
      {open === 'contact' && <ContactForm defaultOrganizationId={organization.id} onClose={close} />}
      {open === 'delete' && (
        <DeleteDialog
          title={`Supprimer ${organization.name} ?`}
          consequence={organizationDeletion(organization)}
          successMessage="Organisation supprimée."
          id={organization.id}
          mutation={remove}
          onClose={close}
          onDeleted={() => void navigate('/organisations', { replace: true })}
        />
      )}
    </>
  )
}
