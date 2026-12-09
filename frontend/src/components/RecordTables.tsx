import { Email } from './Email'
import { Link } from 'react-router'
import type { Contact, Deal } from '../api/types'
import { StageBadge, StatusBadge } from './Badge'
import { EmptyState } from './EmptyState'
import { CloseDate } from './LateMarker'
import { Money } from './Money'

/** Compact linked-record tables for detail pages. */
export function DealsMiniTable({ deals, empty }: { deals: Deal[]; empty: React.ReactNode }) {
  if (!deals.length) return <>{empty}</>
  return (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            <th>Deal</th>
            <th>Stage</th>
            <th className="right">Value</th>
            <th>Close date</th>
          </tr>
        </thead>
        <tbody>
          {deals.map((d) => (
            <tr key={d.id}>
              <td>
                <Link to={`/deals/${d.id}`}>{d.name}</Link>
              </td>
              <td>
                <StageBadge stage={d.stage} />
              </td>
              <td className="right">
                <Money value={d.value} />
              </td>
              <td>
                <CloseDate date={d.close_date} late={d.is_late} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function ContactsMiniTable({ contacts }: { contacts: Contact[] }) {
  if (!contacts.length) return <EmptyState title="No contacts at this organization yet." />
  return (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            <th>Name</th>
            <th>Job title</th>
            <th>Email</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {contacts.map((c) => (
            <tr key={c.id}>
              <td>
                <Link to={`/contacts/${c.id}`}>{c.name}</Link>
              </td>
              <td>{c.job_title ?? '—'}</td>
              <td>
                <Email value={c.email} />
              </td>
              <td>
                <StatusBadge status={c.status} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
