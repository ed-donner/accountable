import { Plus } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import type { Deal } from '../api/client'
import { useDeals, useDelete } from '../api/queries'
import { type Column, DataTable } from '../components/DataTable'
import { DeleteDialog } from '../components/DeleteDialog'
import { PageHeader } from '../components/PageHeader'
import { OverdueBadge, StageBadge } from '../components/badges'
import { EmptyState, QueryView } from '../components/states'
import { dealDeletion } from '../lib/deletion'
import { formatDate, formatEuros, formatPercent } from '../lib/format'
import { stageLabel, stageRank } from '../lib/stages'
import { useDealForm } from './DealFormProvider'

const COLUMNS: Column<Deal>[] = [
  {
    id: 'name',
    header: 'Nom',
    value: (d) => d.name,
    render: (d) => (
      <Link className="link" to={`/affaires/${d.id}`}>
        {d.name}
      </Link>
    ),
  },
  {
    id: 'organization',
    header: 'Organisation',
    value: (d) => d.organization?.name,
    render: (d) =>
      d.organization && (
        <Link className="link" to={`/organisations/${d.organization.id}`}>
          {d.organization.name}
        </Link>
      ),
  },
  { id: 'stage', header: 'Étape', value: (d) => stageRank(d.stage), render: (d) => <StageBadge stage={d.stage} /> },
  {
    id: 'value',
    header: 'Valeur',
    value: (d) => d.value_cents,
    render: (d) => formatEuros(d.value_cents),
    numeric: true,
  },
  {
    id: 'probability',
    header: 'Probabilité',
    value: (d) => d.probability,
    render: (d) => formatPercent(d.probability),
    numeric: true,
  },
  {
    id: 'close_date',
    header: 'Conclusion',
    value: (d) => d.close_date,
    render: (d) => (
      <span className="with-chip">
        {d.close_date && <span className="num">{formatDate(d.close_date)}</span>}
        {d.is_overdue && <OverdueBadge />}
      </span>
    ),
  },
]
const searchFields = (d: Deal) => [d.name, d.organization?.name, d.contact?.name, stageLabel(d.stage)]

export function DealsTable() {
  const deals = useDeals()
  const remove = useDelete('deals')
  const openDealForm = useDealForm()
  const [deleting, setDeleting] = useState<Deal>()
  return (
    <>
      <PageHeader title="Affaires">
        <button className="button primary" type="button" onClick={() => openDealForm({})}>
          <Plus size={16} aria-hidden />
          Nouvelle affaire
        </button>
      </PageHeader>
      <QueryView query={deals}>
        {(records) => (
          <DataTable
            label="Affaires"
            records={records}
            columns={COLUMNS}
            initialSort="close_date"
            searchFields={searchFields}
            onEdit={(deal) => openDealForm({ deal })}
            onDelete={setDeleting}
            empty={
              <EmptyState title="Aucune affaire">
                <p>Ajoutez votre première vente potentielle.</p>
              </EmptyState>
            }
          />
        )}
      </QueryView>
      {deleting && (
        <DeleteDialog
          title={`Supprimer ${deleting.name} ?`}
          consequence={dealDeletion(deleting)}
          successMessage="Affaire supprimée."
          id={deleting.id}
          mutation={remove}
          onClose={() => setDeleting(undefined)}
        />
      )}
    </>
  )
}
