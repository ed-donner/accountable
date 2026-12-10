import { forwardRef, type HTMLAttributes } from 'react'
import type { Deal } from '../../api/types'
import { LatePill } from '../../components/LateMarker'
import { formatDate, formatMoney, formatPercent, initials, isoDate } from '../../lib/format'

interface Props extends HTMLAttributes<HTMLDivElement> {
  deal: Deal
  dragging?: boolean
  overlay?: boolean
}

/** R71: name, organization, value, probability, close date, the contact's initials; late deals marked. */
export const Card = forwardRef<HTMLDivElement, Props>(function Card(
  { deal, dragging, overlay, className = '', ...rest },
  ref,
) {
  return (
    <div
      ref={ref}
      className={`deal-card${dragging ? ' placeholder' : ''}${overlay ? ' lifted' : ''} ${className}`}
      {...rest}
    >
      <div className="deal-card-name">{deal.name}</div>
      <div className="muted small">{deal.organization_name ?? 'No organization'}</div>
      <div className="deal-card-row">
        <span className="num">{formatMoney(deal.value)}</span>
        <span className="num muted">{formatPercent(deal.probability)}</span>
      </div>
      <div className="deal-card-row">
        {deal.is_late && deal.close_date ? (
          <LatePill date={deal.close_date} today={isoDate()} />
        ) : (
          <span className="mono small muted">{formatDate(deal.close_date)}</span>
        )}
        {deal.contact_name && (
          <span className="initials" title={deal.contact_name} aria-label={`Main contact ${deal.contact_name}`}>
            {initials(deal.contact_name)}
          </span>
        )}
      </div>
    </div>
  )
})
