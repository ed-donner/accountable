import { useDroppable } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import type { Deal } from '../api/types'
import { useT } from '../i18n/useT'
import type { Stage } from '../lib/stages'
import { DealCard } from './DealCard'

export const columnId = (stage: Stage) => `column:${stage}`

/** One stage's column: a drop area and a sortable list. */
export function Column({ stage, deals }: { stage: Stage; deals: Deal[] }) {
  const { t } = useT()
  const { setNodeRef, isOver } = useDroppable({ id: columnId(stage) })
  return (
    <div
      ref={setNodeRef}
      className={`column${isOver ? ' over' : ''}`}
      data-stage={stage}
      aria-label={t('pipeline.column', { stage: t(`stage.${stage}`) })}
      role="list"
    >
      <SortableContext id={columnId(stage)} items={deals.map((d) => d.id)} strategy={verticalListSortingStrategy}>
        {deals.map((deal) => (
          <DealCard key={deal.id} deal={deal} />
        ))}
      </SortableContext>
      {deals.length === 0 && <p className="column-empty">{t('pipeline.drop')}</p>}
    </div>
  )
}
