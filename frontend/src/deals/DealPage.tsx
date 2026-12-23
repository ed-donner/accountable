import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { Timeline } from '../activities/Timeline'
import type { DealPage as Data } from '../api/client'
import { useDeal, useDelete } from '../api/queries'
import { DeleteDialog } from '../components/DeleteDialog'
import { Details } from '../components/Details'
import { PageHeader } from '../components/PageHeader'
import { RecordActions } from '../components/RecordActions'
import { OverdueBadge, StageBadge } from '../components/badges'
import { QueryView } from '../components/states'
import { dealDeletion } from '../lib/deletion'
import { formatDate, formatEuros, formatPercent } from '../lib/format'
import { closeDateLabel } from '../lib/stages'
import { useDealForm } from './DealFormProvider'

export function DealPage() {
  const { id = '' } = useParams()
  return <QueryView query={useDeal(id)}>{(data) => <Content key={data.id} deal={data} />}</QueryView>
}

function Content({ deal }: { deal: Data }) {
  const [deleting, setDeleting] = useState(false)
  const remove = useDelete('deals')
  const navigate = useNavigate()
  const openDealForm = useDealForm()
  const { organization, contact } = deal
  return (
    <>
      <PageHeader
        title={deal.name}
        parent={{ to: '/affaires', label: 'Affaires' }}
        badge={deal.is_overdue && <OverdueBadge />}
      >
        <RecordActions onEdit={() => openDealForm({ deal })} onDelete={() => setDeleting(true)} />
      </PageHeader>
      <div className="record-grid">
        <Details
          items={[
            { label: 'Étape', value: <StageBadge stage={deal.stage} /> },
            { label: 'Valeur', value: <span className="num">{formatEuros(deal.value_cents)}</span> },
            { label: 'Probabilité', value: <span className="num">{formatPercent(deal.probability)}</span> },
            {
              label: closeDateLabel(deal.stage),
              value: deal.close_date && <span className="num">{formatDate(deal.close_date)}</span>,
            },
            {
              label: 'Organisation',
              value: organization && (
                <Link className="link" to={`/organisations/${organization.id}`}>
                  {organization.name}
                </Link>
              ),
            },
            {
              label: 'Contact principal',
              value: contact && (
                <Link className="link" to={`/contacts/${contact.id}`}>
                  {contact.name}
                </Link>
              ),
            },
          ]}
        />
        <Timeline activities={deal.activities} parent={{ deal_id: deal.id }} />
      </div>
      {deleting && (
        <DeleteDialog
          title={`Supprimer ${deal.name} ?`}
          consequence={dealDeletion(deal)}
          successMessage="Affaire supprimée."
          id={deal.id}
          mutation={remove}
          onClose={() => setDeleting(false)}
          onDeleted={() => void navigate('/affaires', { replace: true })}
        />
      )}
    </>
  )
}
