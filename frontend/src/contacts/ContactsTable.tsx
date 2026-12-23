import { Plus } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import type { Contact, ContactStatus } from '../api/client'
import { useContacts, useDelete } from '../api/queries'
import { type Column, DataTable } from '../components/DataTable'
import { DeleteDialog } from '../components/DeleteDialog'
import { EmailLink } from '../components/links'
import { PageHeader } from '../components/PageHeader'
import { StatusBadge } from '../components/badges'
import { EmptyState, QueryView } from '../components/states'
import { contactDeletion } from '../lib/deletion'
import { STATUSES, statusRank } from '../lib/stages'
import { ContactForm } from './ContactForm'

const COLUMNS: Column<Contact>[] = [
  {
    id: 'name',
    header: 'Nom',
    value: (c) => c.name,
    render: (c) => (
      <Link className="link" to={`/contacts/${c.id}`}>
        {c.name}
      </Link>
    ),
  },
  {
    id: 'organization',
    header: 'Organisation',
    value: (c) => c.organization?.name,
    render: (c) =>
      c.organization && (
        <Link className="link" to={`/organisations/${c.organization.id}`}>
          {c.organization.name}
        </Link>
      ),
  },
  { id: 'job_title', header: 'Poste', value: (c) => c.job_title },
  {
    id: 'email',
    header: 'E-mail',
    value: (c) => c.email,
    render: (c) => <EmailLink email={c.email} />,
  },
  {
    id: 'phone',
    header: 'Téléphone',
    value: (c) => c.phone,
    render: (c) => <span className="num">{c.phone}</span>,
  },
  {
    id: 'status',
    header: 'Statut',
    value: (c) => statusRank(c.status),
    render: (c) => <StatusBadge status={c.status} />,
  },
]
const searchFields = (c: Contact) => [c.name, c.organization?.name, c.job_title, c.email, c.phone]

export function ContactsTable() {
  const contacts = useContacts()
  const remove = useDelete('contacts')
  const [editing, setEditing] = useState<Contact | 'new'>()
  const [deleting, setDeleting] = useState<Contact>()
  return (
    <>
      <PageHeader title="Contacts">
        <button className="button primary" type="button" onClick={() => setEditing('new')}>
          <Plus size={16} aria-hidden />
          Nouveau contact
        </button>
      </PageHeader>
      <QueryView query={contacts}>
        {(records) => <FilteredTable contacts={records} onEdit={setEditing} onDelete={setDeleting} />}
      </QueryView>
      {editing && (
        <ContactForm contact={editing === 'new' ? undefined : editing} onClose={() => setEditing(undefined)} />
      )}
      {deleting && (
        <DeleteDialog
          title={`Supprimer ${deleting.name} ?`}
          consequence={contactDeletion(deleting)}
          successMessage="Contact supprimé."
          id={deleting.id}
          mutation={remove}
          onClose={() => setDeleting(undefined)}
        />
      )}
    </>
  )
}

export function FilteredTable({
  contacts,
  onEdit,
  onDelete,
}: {
  contacts: Contact[]
  onEdit: (contact: Contact) => void
  onDelete: (contact: Contact) => void
}) {
  const [status, setStatus] = useState<ContactStatus>()
  const records = useMemo(
    () => (status ? contacts.filter((contact) => contact.status === status) : contacts),
    [contacts, status],
  )
  const choices = [{ id: undefined, plural: 'Tous' }, ...STATUSES]
  return (
    <DataTable
      label="Contacts"
      records={records}
      columns={COLUMNS}
      initialSort="name"
      searchFields={searchFields}
      onEdit={onEdit}
      onDelete={onDelete}
      isFiltered={contacts.length > 0}
      filter={
        <div className="segments" role="group" aria-label="Filtrer par statut">
          {choices.map((choice) => (
            <button
              key={choice.plural}
              type="button"
              aria-pressed={status === choice.id}
              onClick={() => setStatus(choice.id)}
            >
              {choice.plural}
            </button>
          ))}
        </div>
      }
      empty={
        <EmptyState title="Aucun contact">
          <p>Ajoutez la première personne avec qui vous traitez.</p>
        </EmptyState>
      }
    />
  )
}
