import { Link } from 'react-router'
import type { Dashboard, TimelineEntry } from '../api/types'
import { StageChip } from '../components/StageChip'
import { TypeIcon } from '../components/TypeIcon'
import { useFormat } from '../i18n/useFormat'
import { useT } from '../i18n/useT'
import { formatWhen } from '../lib/format'

function On({ entry }: { entry: TimelineEntry }) {
  if (entry.deal) return <Link to={`/deals/${entry.deal.id}`}>{entry.deal.name}</Link>
  if (entry.contact) return <Link to={`/contacts/${entry.contact.id}`}>{entry.contact.name}</Link>
  return null
}

/** The 10 newest timeline entries across every record. */
export function RecentActivity({ recent }: { recent: Dashboard['recent'] }) {
  const { t } = useT()
  const format = useFormat()
  return (
    <section className="panel" style={{ gridColumn: 'span 5' }} aria-label={t('recent.title')}>
      <h2>{t('recent.title')}</h2>
      <p className="sub">{t('recent.sub')}</p>
      {recent.length === 0 ? (
        <div className="empty">
          <p className="serif">{t('recent.empty')}</p>
        </div>
      ) : (
        <table className="small-table recent">
          <thead>
            <tr>
              <th>{t('recent.what')}</th>
              <th>{t('recent.on')}</th>
              <th className="num">{t('recent.when')}</th>
            </tr>
          </thead>
          <tbody>
            {recent.map((e) => (
              <tr key={`${e.kind}${e.id}`}>
                <td>
                  {e.kind === 'stage_change' ? (
                    <span
                      className="what"
                      aria-label={t('timeline.moved', {
                        from: t(`stage.${e.from_stage!}`),
                        to: t(`stage.${e.to_stage!}`),
                      })}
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
                <td className="num muted">{formatWhen(e.at, t, format)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  )
}
