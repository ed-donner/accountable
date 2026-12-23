import { useDroppable } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { Plus } from 'lucide-react'
import type { Deal, Stage } from '../api/client'
import { StageDot } from '../components/badges'
import { formatTotal } from '../lib/format'
import { stageLabel } from '../lib/stages'
import { SortableDealCard } from './DealCard'
import type { Totals } from './board'
import { columnId } from './dragging'

export function PipelineColumn({
  stage,
  deals,
  totals,
  onAdd,
}: {
  stage: Stage
  deals: Deal[]
  /** Totaux enregistrés : ils ne changent qu'au dépôt, pas pendant l'aperçu. */
  totals: Totals
  onAdd: () => void
}) {
  const { setNodeRef } = useDroppable({ id: columnId(stage), data: { stage } })
  const label = stageLabel(stage)
  return (
    <section ref={setNodeRef} className="column" aria-label={label}>
      <header>
        <h2>
          <StageDot stage={stage} />
          {label}
          <span className="num column-count">{totals.count}</span>
        </h2>
        <div className="num column-value">{formatTotal(totals.value)}</div>
        <div className="column-expected">
          Attendu <span className="num">{formatTotal(totals.expected)}</span>
        </div>
      </header>
      <SortableContext items={deals.map(({ id }) => id)} strategy={verticalListSortingStrategy}>
        <div className="cards">
          {deals.map((deal) => (
            <SortableDealCard key={deal.id} deal={deal} column={stage} />
          ))}
        </div>
      </SortableContext>
      <button className="column-add" type="button" aria-label={`Ajouter une affaire : ${label}`} onClick={onAdd}>
        <Plus size={15} aria-hidden />
        Ajouter
      </button>
    </section>
  )
}
