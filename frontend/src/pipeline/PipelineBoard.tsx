import {
  DndContext,
  type DragEndEvent,
  type DragOverEvent,
  DragOverlay,
  KeyboardSensor,
  MeasuringStrategy,
  PointerSensor,
  type UniqueIdentifier,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import { useMemo, useState } from 'react'
import type { Deal, Stage } from '../api/client'
import { PageHeader } from '../components/PageHeader'
import { QueryView } from '../components/states'
import { useDealForm } from '../deals/DealFormProvider'
import { formatTotal } from '../lib/format'
import { STAGES, stageLabel } from '../lib/stages'
import { FloatingDealCard } from './DealCard'
import { PipelineColumn } from './PipelineColumn'
import { type Move, openTotals, relocate, toBoard, totals } from './board'
import { announcements, detectCollision, instructions, isColumnId, keyboardCoordinates } from './dragging'
import { useMoveDeal } from './useMoveDeal'

export function PipelineBoard() {
  const { query, deals, move } = useMoveDeal()
  const summary = deals && openTotals(deals)
  return (
    <>
      <PageHeader title="Pipeline">
        {summary && (
          <dl className="board-totals">
            <div>
              <dt>Affaires ouvertes</dt>
              <dd className="num">{formatTotal(summary.value)}</dd>
            </div>
            <div>
              <dt>Chiffre d'affaires attendu</dt>
              <dd className="num">{formatTotal(summary.expected)}</dd>
            </div>
          </dl>
        )}
      </PageHeader>
      <QueryView query={query}>{() => <Columns deals={deals!} onMove={move} />}</QueryView>
    </>
  )
}

function Columns({ deals, onMove }: { deals: Deal[]; onMove: (move: Move) => void }) {
  const openDealForm = useDealForm()
  const saved = useMemo(() => toBoard(deals), [deals])
  const [draggedId, setDraggedId] = useState<number>()
  /** Où la carte s'affiche pendant qu'elle survole une autre colonne. */
  const [preview, setPreview] = useState<Move>()
  const board = useMemo(() => (preview ? relocate(saved, preview) : saved), [saved, preview])
  const dragged = deals.find(({ id }) => id === draggedId)

  const sensors = useSensors(
    // Une distance minimale : un simple clic ouvre l'affaire.
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: keyboardCoordinates }),
  )

  /** La colonne et la place d'une carte telle qu'affichée. */
  const locate = (id: UniqueIdentifier) => {
    for (const { id: stage } of STAGES) {
      const position = board[stage].findIndex((deal) => deal.id === id)
      if (position >= 0) return { stage, position }
    }
    return undefined
  }

  const onDragOver = ({ active, over }: DragOverEvent) => {
    const from = locate(active.id)
    const stage = over?.data.current?.stage as Stage | undefined
    if (!over || !stage || !from || from.stage === stage) return
    const target = isColumnId(over.id) ? undefined : locate(over.id)
    let position = board[stage].length
    if (target) {
      const card = active.rect.current.translated
      const isBelow = card && card.top + card.height / 2 > over.rect.top + over.rect.height / 2
      position = target.position + (isBelow ? 1 : 0)
    }
    setPreview({ id: Number(active.id), stage, position })
  }

  const finish = () => {
    setDraggedId(undefined)
    setPreview(undefined)
  }

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    finish()
    const id = Number(active.id)
    const deal = deals.find((candidate) => candidate.id === id)
    if (!over || !deal) return
    // Dans une colonne vide, la carte est visée elle-même dès que l'aperçu l'y a placée.
    const target = isColumnId(over.id) ? locate(id) : locate(over.id)
    if (!target || (target.stage === deal.stage && target.position === saved[deal.stage].indexOf(deal))) return
    onMove({ id, ...target })
  }

  const describe = (id: UniqueIdentifier) => {
    const place = locate(id)
    if (!place) return `colonne ${stageLabel(String(id).split(':')[1] as Stage)}, vide`
    return `colonne ${stageLabel(place.stage)}, place ${place.position + 1} sur ${board[place.stage].length}`
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={detectCollision}
      measuring={{ droppable: { strategy: MeasuringStrategy.Always } }}
      accessibility={{
        announcements: announcements((id) => deals.find((deal) => deal.id === id)?.name ?? '', describe),
        screenReaderInstructions: instructions,
      }}
      onDragStart={({ active }) => setDraggedId(Number(active.id))}
      onDragOver={onDragOver}
      onDragEnd={onDragEnd}
      onDragCancel={finish}
    >
      <div className="board">
        {STAGES.map(({ id: stage }) => (
          <PipelineColumn
            key={stage}
            stage={stage}
            deals={board[stage]}
            totals={totals(saved[stage])}
            onAdd={() => openDealForm({ defaults: { stage } })}
          />
        ))}
      </div>
      <DragOverlay dropAnimation={null}>{dragged && <FloatingDealCard deal={dragged} />}</DragOverlay>
    </DndContext>
  )
}
