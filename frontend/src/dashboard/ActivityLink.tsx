import { Link } from 'react-router'
import type { Activity } from '../api/client'

/** Le contact ou l'affaire d'une activité. */
export function ActivityLink({ activity: { contact, deal } }: { activity: Activity }) {
  const target = deal ? `/affaires/${deal.id}` : `/contacts/${contact?.id}`
  return (
    <Link className="link feed-link" to={target}>
      {(deal ?? contact)?.name}
    </Link>
  )
}
