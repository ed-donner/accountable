import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { useNavigate } from 'react-router'
import type { Deal } from '../api/types'
import { ProbabilityRing } from '../components/ProbabilityRing'
import { useFormat } from '../i18n/useFormat'
import { useT } from '../i18n/useT'
import { STAGE } from '../lib/stages'

/** The card's face, used on the board and in the drag overlay. */
export function CardFace({ deal, floating }: { deal: Deal; floating?: boolean }) {
  const { t } = useT()
  const { money, formatShortDate } = useFormat()
  return (
    <div className={`card${deal.late ? ' late' : ''}${floating ? ' floating' : ''}`}>
      <ProbabilityRing percent={deal.probability} color={STAGE[deal.stage].color} />
      <div className="card-body">
        <div className="card-name">{deal.name}</div>
        <div className="card-org">{deal.organization_name}</div>
        {deal.late && <span className="late-chip card-late">{t('pipeline.late', { days: deal.days_late })}</span>}
        <div className="card-line">
          <b>{money(deal.value)}</b>
          <span className={deal.late ? 'late-date' : ''}>{formatShortDate(deal.close_date)}</span>
        </div>
      </div>
    </div>
  )
}

/**
 * A draggable card. Click or Enter opens the deal; Space picks it up for a keyboard move.
 * dnd-kit's attributes already make it a focusable button; role and tabIndex repeat that where linting can see it.
 */
export function DealCard({ deal }: { deal: Deal }) {
  const navigate = useNavigate()
  const { t } = useT()
  const { money } = useFormat()
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: deal.id })
  return (
    <div
      ref={setNodeRef}
      className={`card-slot${isDragging ? ' ghost' : ''}`}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      data-deal={deal.name}
      {...attributes}
      {...listeners}
      role="button"
      tabIndex={0}
      onClick={() => navigate(`/deals/${deal.id}`)}
      onKeyDown={(e) => {
        if (e.key === 'Enter') navigate(`/deals/${deal.id}`)
        else listeners?.onKeyDown?.(e)
      }}
      aria-roledescription={t('pipeline.card')}
      aria-label={t('pipeline.cardLabel', { name: deal.name, value: money(deal.value) })}
    >
      <CardFace deal={deal} />
    </div>
  )
}
