import { Link, useNavigate } from 'react-router'
import type { Deal } from '../api/types'
import { useFormat } from '../i18n/useFormat'
import { useT } from '../i18n/useT'
import { StageChip } from './StageChip'

/** A small table of deals on a detail page. */
export function DealList({ deals }: { deals: Deal[] }) {
  const navigate = useNavigate()
  const { t } = useT()
  const { money, formatDate } = useFormat()
  if (deals.length === 0) return <p className="panel-empty">{t('dealList.empty')}</p>
  return (
    <table className="small-table">
      <thead>
        <tr>
          <th>{t('dealList.name')}</th>
          <th>{t('dealList.stage')}</th>
          <th className="num">{t('dealList.value')}</th>
          <th className="num">{t('dealList.closeDate')}</th>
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
                  {t('common.late')}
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
