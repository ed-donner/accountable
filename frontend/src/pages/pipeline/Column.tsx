import { useDroppable } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { Plus } from 'lucide-react'
import type { Deal } from '../../api/types'
import { totals } from '../../lib/board'
import { formatMoney, plural } from '../../lib/format'
import { isOpenStage, STAGE_COLORS, STAGE_LABELS, type StageId } from '../../lib/stages'
import { SortableCard } from './SortableCard'

interface Props {
  stage: StageId
  deals: Deal[]
  onAdd: (stage: StageId) => void
}

export const columnId = (stage: StageId) => `column-${stage}`

/** R73: each column shows its count, total value and, for open stages, expected revenue. */
export function Column({ stage, deals, onAdd }: Props) {
  const { setNodeRef, isOver } = useDroppable({ id: columnId(stage), data: { stage } })
  const t = totals(deals)
  const open = isOpenStage(stage)
  return (
    <section
      className={`board-column${open ? '' : ' closed'}${isOver ? ' over' : ''}`}
      aria-label={`${STAGE_LABELS[stage]} column`}
      data-stage={stage}
    >
      <header className="board-column-head">
        <div className="board-column-title">
          <span className="dot" style={{ background: STAGE_COLORS[stage].bg }} aria-hidden />
          <h2>{STAGE_LABELS[stage]}</h2>
          <span className="num muted" data-testid="column-count">
            {t.count}
          </span>
          <button
            type="button"
            className="icon-btn"
            aria-label={`Add deal in ${STAGE_LABELS[stage]}`}
            title={`Add deal in ${STAGE_LABELS[stage]}`}
            onClick={() => onAdd(stage)}
          >
            <Plus size={16} />
          </button>
        </div>
        <div className="board-column-figures">
          <span className="num" data-testid="column-value">
            {formatMoney(t.value)}
          </span>
          {open && (
            <span className="muted small">
              Expected{' '}
              <span className="num" data-testid="column-expected">
                {formatMoney(t.expected)}
              </span>
            </span>
          )}
        </div>
      </header>
      <SortableContext id={columnId(stage)} items={deals.map((d) => d.id)} strategy={verticalListSortingStrategy}>
        <div ref={setNodeRef} className="board-cards" aria-label={plural(t.count, 'deal')}>
          {deals.map((d) => (
            <SortableCard key={d.id} deal={d} />
          ))}
        </div>
      </SortableContext>
    </section>
  )
}
