import { Link, useNavigate } from 'react-router'
import type { Deal } from '../api/types'
import { formatDate, money } from '../lib/format'
import { StageChip } from './StageChip'

/** A small table of deals on a detail page. */
export function DealList({ deals }: { deals: Deal[] }) {
  const navigate = useNavigate()
  if (deals.length === 0) return <p className="panel-empty">No deals yet.</p>
  return (
    <table className="small-table">
      <thead>
        <tr>
          <th>Name</th>
          <th>Stage</th>
          <th className="num">Value</th>
          <th className="num">Close date</th>
        </tr>
      </thead>
      <tbody>
        {deals.map((d) => (
          <tr key={d.id} className="clickable" onClick={() => navigate(`/deals/${d.id}`)} style={{ cursor: 'pointer' }}>
            <td className="cell-name">
              <Link to={`/deals/${d.id}`} style={{ color: 'inherit' }}>
                {d.name}
              </Link>
            </td>
            <td>
              <StageChip stage={d.stage} />
            </td>
            <td className="num">{money(d.value)}</td>
            <td className="num" style={d.late ? { color: 'var(--raspberry-text)', fontWeight: 600 } : undefined}>
              {d.late && (
                <span className="late-chip" style={{ marginRight: 6 }}>
                  Late
                </span>
              )}
              {formatDate(d.close_date)}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
