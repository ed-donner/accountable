// Listes d'enregistrements liés, communes aux pages d'une organisation et d'un contact.
import { Link } from 'react-router'
import type { Contact, Deal } from '../api/client'
import { formatDate, formatEuros } from '../lib/format'
import { closeDateLabel } from '../lib/stages'
import { OverdueBadge, StageBadge, StatusBadge } from './badges'

export function LinkedDeals({ deals }: { deals: Deal[] }) {
  if (deals.length === 0) return <p className="soft">Aucune affaire.</p>
  return (
    <ul className="record-list">
      {deals.map((deal) => (
        <li key={deal.id}>
          <div className="main">
            <Link className="link" to={`/affaires/${deal.id}`}>
              {deal.name}
            </Link>
            {deal.close_date && (
              <small>
                {closeDateLabel(deal.stage)} <span className="num">{formatDate(deal.close_date)}</span>
              </small>
            )}
          </div>
          <div className="side">
            {deal.is_overdue && <OverdueBadge />}
            <StageBadge stage={deal.stage} />
            <span className="num">{formatEuros(deal.value_cents)}</span>
          </div>
        </li>
      ))}
    </ul>
  )
}

export function LinkedContacts({ contacts }: { contacts: Contact[] }) {
  if (contacts.length === 0) return <p className="soft">Aucun contact.</p>
  return (
    <ul className="record-list">
      {contacts.map((contact) => (
        <li key={contact.id}>
          <div className="main">
            <Link className="link" to={`/contacts/${contact.id}`}>
              {contact.name}
            </Link>
            {contact.job_title && <small>{contact.job_title}</small>}
          </div>
          <StatusBadge status={contact.status} />
        </li>
      ))}
    </ul>
  )
}
