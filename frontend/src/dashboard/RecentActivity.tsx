import { Link } from 'react-router'
import type { Dashboard, TimelineEntry } from '../api/types'
import { StageChip } from '../components/StageChip'
import { TypeIcon } from '../components/TypeIcon'
import { formatWhen } from '../lib/format'
import { STAGE } from '../lib/stages'

function On({ entry }: { entry: TimelineEntry }) {
  if (entry.deal) return <Link to={`/deals/${entry.deal.id}`}>{entry.deal.name}</Link>
  if (entry.contact) return <Link to={`/contacts/${entry.contact.id}`}>{entry.contact.name}</Link>
  return null
}

/** The 10 newest timeline entries across every record. */
export function RecentActivity({ recent }: { recent: Dashboard['recent'] }) {
  return (
    <section className="panel" style={{ gridColumn: 'span 5' }} aria-label="Recent activity">
      <h2>Recent activity</h2>
      <p className="sub">Across every contact and deal</p>
      {recent.length === 0 ? (
        <div className="empty">
          <p className="serif">No activity yet</p>
        </div>
      ) : (
        <table className="small-table recent">
          <thead>
            <tr>
              <th>What</th>
              <th>On</th>
              <th className="num">When</th>
            </tr>
          </thead>
          <tbody>
            {recent.map((e) => (
              <tr key={`${e.kind}${e.id}`}>
                <td>
                  {e.kind === 'stage_change' ? (
                    <span
                      className="what"
                      aria-label={`Moved from ${STAGE[e.from_stage!].label} to ${STAGE[e.to_stage!].label}`}
                    >
                      <TypeIcon type="stage" /> <StageChip stage={e.from_stage!} /> → <StageChip stage={e.to_stage!} />
                    </span>
                  ) : (
                    <span className="what">
                      <TypeIcon type={e.type!} /> {e.description}
                    </span>
                  )}
                </td>
                <td>
                  <On entry={e} />
                </td>
                <td className="num muted">{formatWhen(e.at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  )
}
