import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { GripVertical } from 'lucide-react'
import type { KeyboardEventHandler, PointerEventHandler, ReactNode } from 'react'
import { Link, useNavigate } from 'react-router'
import type { Deal, Stage } from '../api/client'
import { OverdueBadge } from '../components/badges'
import { formatDate, formatEuros, formatPercent } from '../lib/format'
import { isOpen } from '../lib/stages'

/**
 * Une carte du tableau. À la souris, elle se saisit n'importe où ; au clavier, par sa poignée.
 * `column` est la colonne où elle s'affiche, différente de son étape pendant un déplacement.
 */
export function SortableDealCard({ deal, column }: { deal: Deal; column: Stage }) {
  const navigate = useNavigate()
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } =
    useSortable({ id: deal.id, data: { stage: column } })
  return (
    <article
      ref={setNodeRef}
      className={isDragging ? 'deal-card dragging' : 'deal-card'}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      aria-label={deal.name}
      onPointerDown={listeners?.onPointerDown as PointerEventHandler | undefined}
      onClick={(event) => {
        // Le lien et la poignée gardent leur propre comportement.
        if (!(event.target as Element).closest('a, button')) void navigate(`/affaires/${deal.id}`)
      }}
    >
      <CardContent deal={deal}>
        <button
          {...attributes}
          ref={setActivatorNodeRef}
          type="button"
          className="deal-handle"
          aria-label={`Déplacer ${deal.name}`}
          onKeyDown={listeners?.onKeyDown as KeyboardEventHandler | undefined}
        >
          <GripVertical size={15} aria-hidden />
        </button>
      </CardContent>
    </article>
  )
}

/** La carte qui suit le pointeur. */
export const FloatingDealCard = ({ deal }: { deal: Deal }) => (
  <div className="deal-card floating">
    <CardContent deal={deal} />
  </div>
)

function CardContent({ deal, children }: { deal: Deal; children?: ReactNode }) {
  return (
    <>
      <div className="deal-card-title">
        <Link className="link" to={`/affaires/${deal.id}`} draggable={false}>
          {deal.name}
        </Link>
        {children}
      </div>
      {deal.organization && <div className="deal-card-organization">{deal.organization.name}</div>}
      <div className="deal-card-figures">
        <b className="num">{formatEuros(deal.value_cents)}</b>
        <span className="num">{formatPercent(deal.probability)}</span>
      </div>
      {deal.close_date && (
        <div className="deal-card-date">
          {isOpen(deal.stage) ? 'Prévue' : 'Conclue'} <span className="num">{formatDate(deal.close_date)}</span>
        </div>
      )}
      {deal.is_overdue && <OverdueBadge />}
    </>
  )
}
