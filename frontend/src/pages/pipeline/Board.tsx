import { useMemo, useRef, useState } from 'react'
import {
  closestCorners,
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type Announcements,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
  type KeyboardCoordinateGetter,
  type UniqueIdentifier,
} from '@dnd-kit/core'
import { arrayMove, sortableKeyboardCoordinates } from '@dnd-kit/sortable'
import type { Deal } from '../../api/types'
import { groupByStage, type Columns } from '../../lib/board'
import { STAGE_IDS, STAGE_LABELS, type StageId } from '../../lib/stages'
import { Card } from './Card'
import { Column, columnId } from './Column'
import type { MoveVars } from './useMoveDeal'

interface Props {
  deals: Deal[]
  onMove: (vars: MoveVars) => void
  onAdd: (stage: StageId) => void
}

type Order = Record<StageId, number[]>

/**
 * Arrow keys for the keyboard sensor (R75): Left and Right go to the neighbouring column,
 * Up and Down move within a column as dnd-kit's sortable helper does.
 */
export const boardKeyboardCoordinates: KeyboardCoordinateGetter = (event, args) => {
  if (event.code !== 'ArrowLeft' && event.code !== 'ArrowRight') return sortableKeyboardCoordinates(event, args)
  event.preventDefault()
  const { collisionRect, droppableRects } = args.context
  if (!collisionRect) return undefined
  const centre = collisionRect.left + collisionRect.width / 2
  const columns = STAGE_IDS.map((s) => droppableRects.get(columnId(s)))
  const current = columns.findIndex((r) => r && centre >= r.left && centre <= r.left + r.width)
  const next = current + (event.code === 'ArrowRight' ? 1 : -1)
  const rect = current >= 0 ? columns[next] : undefined
  return rect ? { x: rect.left, y: rect.top } : undefined
}

const toOrder = (cols: Columns): Order =>
  Object.fromEntries(STAGE_IDS.map((s) => [s, cols[s].map((d) => d.id)])) as Order

/**
 * Six columns with dnd-kit (R70–R75). While a card is dragged, the board keeps its own order so
 * the card can travel between columns; on drop it reports the stage and index to save.
 */
export function Board({ deals, onMove, onAdd }: Props) {
  const byId = useMemo(() => new Map(deals.map((d) => [d.id, d])), [deals])
  const serverOrder = useMemo(() => toOrder(groupByStage(deals)), [deals])
  const [dragOrder, setDragOrder] = useState<Order | null>(null)
  const [activeId, setActiveId] = useState<number | null>(null)
  const origin = useRef<{ stage: StageId; index: number } | null>(null)
  const order = dragOrder ?? serverOrder

  const sensors = useSensors(
    // A small distance before a drag starts, so a click still opens the deal.
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: boardKeyboardCoordinates,
      keyboardCodes: { start: ['Space'], cancel: ['Escape'], end: ['Space'] },
    }),
  )

  const stageOf = (id: UniqueIdentifier, o: Order = order): StageId | undefined => {
    if (typeof id === 'string' && id.startsWith('column-')) return id.slice(7) as StageId
    return STAGE_IDS.find((s) => o[s].includes(Number(id)))
  }

  const name = (id: UniqueIdentifier) => byId.get(Number(id))?.name ?? 'Deal'
  const where = (id: UniqueIdentifier | undefined) => {
    if (id === undefined) return 'nowhere'
    const s = stageOf(id)
    if (!s) return 'nowhere'
    const pos = order[s].indexOf(Number(id))
    return `${STAGE_LABELS[s]}${pos >= 0 ? `, position ${pos + 1} of ${order[s].length}` : ''}`
  }
  const announcements: Announcements = {
    onDragStart: ({ active }) => `Picked up ${name(active.id)} in ${where(active.id)}.`,
    onDragOver: ({ active, over }) =>
      over ? `${name(active.id)} is over ${where(over.id)}.` : `${name(active.id)} is not over a column.`,
    onDragEnd: ({ active, over }) =>
      over ? `Dropped ${name(active.id)} in ${where(active.id)}.` : `Dropped ${name(active.id)}.`,
    onDragCancel: ({ active }) => `Cancelled. ${name(active.id)} is back where it was.`,
  }

  const start = ({ active }: DragStartEvent) => {
    const id = Number(active.id)
    const s = stageOf(id, serverOrder)!
    origin.current = { stage: s, index: serverOrder[s].indexOf(id) }
    setActiveId(id)
    setDragOrder(serverOrder)
  }

  // Moving over another column carries the card into it, at the hovered card's place.
  const over = ({ active, over }: DragOverEvent) => {
    if (!over) return
    setDragOrder((o) => {
      if (!o) return o
      const from = stageOf(active.id, o)
      const to = stageOf(over.id, o)
      if (!from || !to || from === to) return o
      const id = Number(active.id)
      const target = o[to]
      const overIndex = target.indexOf(Number(over.id))
      const at = overIndex >= 0 ? overIndex : target.length
      return { ...o, [from]: o[from].filter((x) => x !== id), [to]: [...target.slice(0, at), id, ...target.slice(at)] }
    })
  }

  const end = ({ active, over }: DragEndEvent) => {
    const o = dragOrder
    const begin = origin.current
    setActiveId(null)
    origin.current = null
    if (!o || !begin || !over) {
      setDragOrder(null)
      return
    }
    const id = Number(active.id)
    const stage = stageOf(id, o)!
    let list = o[stage]
    const overIndex = list.indexOf(Number(over.id))
    const current = list.indexOf(id)
    if (overIndex >= 0 && overIndex !== current) list = arrayMove(list, current, overIndex)
    const index = list.indexOf(id)
    setDragOrder(null)
    if (stage !== begin.stage || index !== begin.index) onMove({ id, stage, index })
  }

  const cancel = () => {
    setActiveId(null)
    setDragOrder(null)
    origin.current = null
  }

  const active = activeId !== null ? byId.get(activeId) : undefined

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={start}
      onDragOver={over}
      onDragEnd={end}
      onDragCancel={cancel}
      accessibility={{
        announcements,
        screenReaderInstructions: {
          draggable:
            'To move a deal, press Space. Use the arrow keys to move it, Space to drop it, or Escape to cancel.',
        },
      }}
    >
      <div className="board">
        {STAGE_IDS.map((s) => (
          <Column key={s} stage={s} deals={order[s].map((id) => byId.get(id)!).filter(Boolean)} onAdd={onAdd} />
        ))}
      </div>
      <DragOverlay dropAnimation={null}>{active ? <Card deal={active} overlay /> : null}</DragOverlay>
    </DndContext>
  )
}

export { columnId }
