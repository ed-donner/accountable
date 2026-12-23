import { Plus } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import type { Organization } from '../api/client'
import { useDelete, useOrganizations } from '../api/queries'
import { type Column, DataTable } from '../components/DataTable'
import { DeleteDialog } from '../components/DeleteDialog'
import { PageHeader } from '../components/PageHeader'
import { WebsiteLink } from '../components/links'
import { EmptyState, QueryView } from '../components/states'
import { organizationDeletion } from '../lib/deletion'
import { formatEuros } from '../lib/format'
import { OrganizationForm } from './OrganizationForm'

const COLUMNS: Column<Organization>[] = [
  {
    id: 'name',
    header: 'Nom',
    value: (o) => o.name,
    render: (o) => (
      <Link className="link" to={`/organisations/${o.id}`}>
        {o.name}
      </Link>
    ),
  },
  { id: 'industry', header: 'Secteur', value: (o) => o.industry },
  {
    id: 'website',
    header: 'Site web',
    value: (o) => o.website.replace(/^https?:\/\/(www\.)?/, ''),
    render: (o) => <WebsiteLink url={o.website} />,
  },
  { id: 'contact_count', header: 'Contacts', value: (o) => o.contact_count, numeric: true },
  {
    id: 'open_value_cents',
    header: 'Affaires ouvertes',
    value: (o) => o.open_value_cents,
    render: (o) => formatEuros(o.open_value_cents),
    numeric: true,
  },
]
const searchFields = (o: Organization) => [o.name, o.industry, o.website]

export function OrganizationsTable() {
  const organizations = useOrganizations()
  const remove = useDelete('organizations')
  const [editing, setEditing] = useState<Organization | 'new'>()
  const [deleting, setDeleting] = useState<Organization>()

  const addButton = (
    <button className="button primary" type="button" onClick={() => setEditing('new')}>
      <Plus size={16} aria-hidden />
      Nouvelle organisation
    </button>
  )
  return (
    <>
      <PageHeader title="Organisations">{addButton}</PageHeader>
      <QueryView query={organizations}>
        {(records) => (
          <DataTable
            label="Organisations"
            records={records}
            columns={COLUMNS}
            initialSort="name"
            searchFields={searchFields}
            onEdit={setEditing}
            onDelete={setDeleting}
            empty={
              <EmptyState title="Aucune organisation">
                <p>Ajoutez la première entreprise avec laquelle vous travaillez.</p>
              </EmptyState>
            }
          />
        )}
      </QueryView>
      {editing && (
        <OrganizationForm
          organization={editing === 'new' ? undefined : editing}
          onClose={() => setEditing(undefined)}
        />
      )}
      {deleting && (
        <DeleteDialog
          title={`Supprimer ${deleting.name} ?`}
          consequence={organizationDeletion(deleting)}
          successMessage="Organisation supprimée."
          id={deleting.id}
          mutation={remove}
          onClose={() => setDeleting(undefined)}
        />
      )}
    </>
  )
}
