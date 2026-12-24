import { Link } from 'react-router-dom'
import { Details, PageHeader } from '../../components/layout'
import { RecordDetail } from '../../components/RecordDetail'
import { nameColumn, RecordTable } from '../../components/RecordTable'
import { useDealSpec } from '../deals/screens'
import { Timeline } from '../activities/Timeline'
import type { Contact } from './api'

export const contactSpec = {
  kind: 'contacts' as const,
  columns: [
    nameColumn<Contact>('contacts'),
    { id: 'organization', label: 'Organization', value: (row: Contact) => row.organization_name },
    { id: 'status', label: 'Status', value: (row: Contact) => row.status,
      render: (row: Contact) => <span className={`chip status-${row.status.toLowerCase()}`}>{row.status}</span> },
    { id: 'title', label: 'Job title', value: (row: Contact) => row.job_title ?? '' },
    { id: 'email', label: 'Email', value: (row: Contact) => row.email ?? '' },
    { id: 'phone', label: 'Phone', value: (row: Contact) => row.phone ?? '' },
  ],
}

export function Contacts() {
  return <><PageHeader title="Contacts" /><RecordTable spec={contactSpec} /></>
}

export function ContactDetail() {
  const dealSpec = useDealSpec()
  return <RecordDetail<Contact> kind="contacts" label="Contacts">
    {(contact) => <div className="detail-stack">
      <section className="panel">
        <h2>Contact details</h2>
        <Details fields={[
          ['Organization', <Link to={`/organizations/${contact.organization_id}`}>{contact.organization_name}</Link>],
          ['Status', contact.status],
          ['Job title', contact.job_title],
          ['Email', contact.email && <a href={'mailto:' + contact.email}>{contact.email}</a>],
          ['Phone', contact.phone && <a href={'tel:' + contact.phone}>{contact.phone}</a>],
        ]} />
      </section>
      <RecordTable key={`deals-${contact.id}-${contact.organization_id}`} spec={dealSpec} heading="Linked deals" organizationId={contact.organization_id} contactId={contact.id} />
      <Timeline key={`timeline-${contact.id}`} owner="contacts" id={contact.id} />
    </div>}
  </RecordDetail>
}
