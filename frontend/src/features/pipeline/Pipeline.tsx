import { DndContext, DragOverlay, PointerSensor, pointerWithin, useDraggable, useDroppable, useSensor, useSensors,
  type CollisionDetection, type DragEndEvent, type DragOverEvent } from '@dnd-kit/core'
import { GripVertical } from 'lucide-react'
import { useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useResource } from '../../api'
import { LoadState, PageHeader } from '../../components/layout'
import { MoneyAmount } from '../../components/MoneyAmount'
import { AddRecord } from '../../components/RecordTable'
import { useToday } from '../../dates'
import { money, openStages, stages, type Deal, type Stage } from '../deals/api'
import { DealDate } from '../deals/screens'
import { columnDeals, useBoardMoves, type Board, type Move } from './api'

type Target = { stage: Stage; edge: 'first' | 'last' } | { stage: Stage; edge: 'before' | 'after'; id: number }

const targetInColumn: CollisionDetection = (args) => {
  const { droppableContainers, droppableRects, pointerCoordinates } = args
  if (!pointerCoordinates) return []
  const columns = droppableContainers.filter((container) => container.data.current?.column)
  const [column] = pointerWithin({ ...args, droppableContainers: columns })
  if (!column) return []

  // The column owns the entire drop area. Height alone selects the insertion point.
  const targets = droppableContainers.flatMap((container) => {
    const rect = droppableRects.get(container.id)
    if (container.data.current?.target?.stage !== column.id || !rect) return []
    return [{ id: container.id, distance: Math.max(rect.top - pointerCoordinates.y, pointerCoordinates.y - rect.bottom, 0) }]
  })
  return targets.sort((a, b) => a.distance - b.distance).slice(0, 1)
}

function moveForTarget(target: Target, deal: Deal, board: Board): Move {
  const column = columnDeals(board.deals, target.stage, deal.id)
  let position = 0
  if (target.edge === 'last') position = column.length
  if ('id' in target) {
    position = target.id === deal.id ? deal.position
      : column.findIndex((item) => item.id === target.id) + Number(target.edge === 'after')
  }
  return { id: deal.id, stage: target.stage, position }
}

function DropTarget({ target, className }: { target: Target; className: string }) {
  const { setNodeRef } = useDroppable({
    id: `${target.stage}-${target.edge}-${'id' in target ? target.id : ''}`,
    data: { target },
  })
  return <div ref={setNodeRef} className={className} aria-hidden="true" />
}

function StageColumn({ stage, index, children }: { stage: Stage; index: number; children: ReactNode }) {
  const { setNodeRef } = useDroppable({ id: stage, data: { column: true } })
  return <section ref={setNodeRef} className={`column stage-${index}`} aria-labelledby={`stage-heading-${index}`}>
    {children}
  </section>
}

function CardContent({ deal, today, overlay = false }: { deal: Deal; today: string; overlay?: boolean }) {
  return <>
    {overlay ? <strong className="deal-name">{deal.name}</strong>
      : <Link className="deal-name" to={`/deals/${deal.id}`}>{deal.name}</Link>}
    <p>{deal.organization_name}</p>
    <strong className="card-value number">{money(deal.value_cents)}</strong>
    <DealDate deal={deal} today={today} compact />
  </>
}

function DealCard({ deal, today, blocked, moving, onKey, register }: {
  deal: Deal; today: string; blocked: boolean; moving: boolean
  onKey: (event: KeyboardEvent<HTMLButtonElement>, deal: Deal) => void
  register: (id: number, element: HTMLButtonElement | null) => void
}) {
  const drag = useDraggable({ id: deal.id, disabled: blocked })
  return <div className={`card-slot ${moving ? 'picked' : ''}`} role="listitem" ref={drag.setNodeRef}>
    <article className="deal-card">
      <button ref={(element) => {
        drag.setActivatorNodeRef(element)
        register(deal.id, element)
      }} className="drag-handle" type="button" {...drag.listeners} {...drag.attributes}
        aria-label={`Move ${deal.name}`} aria-describedby="move-instructions" aria-disabled={blocked && !moving}
        aria-pressed={moving} onKeyDown={(event) => onKey(event, deal)}>
        <GripVertical size={17} aria-hidden="true" />
      </button>
      <CardContent deal={deal} today={today} />
    </article>
    <DropTarget target={{ stage: deal.stage, edge: 'before', id: deal.id }} className="target-half target-top" />
    <DropTarget target={{ stage: deal.stage, edge: 'after', id: deal.id }} className="target-half target-bottom" />
  </div>
}

function Insertion({ active }: { active: boolean }) {
  return active ? <span className="insertion" aria-hidden="true" /> : null
}

function BoardView({ saved, onSaved, reload, loading }: {
  saved: Board; onSaved: (board: Board) => void; reload: () => void; loading: boolean
}) {
  const today = useToday()
  const { board, pending, failure, save } = useBoardMoves(saved, today, onSaved)
  const [pointer, setPointer] = useState<number>()
  const [highlight, setHighlight] = useState<Move>()
  const [keyboard, setKeyboard] = useState<Move>()
  const scrollArea = useRef<HTMLDivElement>(null)
  const handles = useRef(new Map<number, HTMLButtonElement>())
  const nextFocus = useRef<number>(undefined)
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }))
  const active = pointer === undefined ? undefined : board.deals.find((deal) => deal.id === pointer)
  const proposal = keyboard ?? highlight
  const locked = pending || loading
  const openCount = openStages.reduce((count, stage) => count + board.totals.stages[stage].count, 0)

  useLayoutEffect(() => {
    if (nextFocus.current !== undefined) {
      handles.current.get(nextFocus.current)?.focus()
      if (!pending) nextFocus.current = undefined
    }
  }, [board, keyboard, pending])

  function register(id: number, element: HTMLButtonElement | null) {
    if (element) handles.current.set(id, element)
    else handles.current.delete(id)
  }

  function pointerMove(event: DragOverEvent | DragEndEvent) {
    const target = event.over?.data.current?.target as Target | undefined
    const deal = saved.deals.find((row) => row.id === event.active.id)
    return target && deal ? moveForTarget(target, deal, saved) : undefined
  }

  const detectDrop: CollisionDetection = (args) => {
    const bounds = scrollArea.current?.getBoundingClientRect()
    const pointer = args.pointerCoordinates
    if (!bounds || !pointer || pointer.x < bounds.left || pointer.x >= bounds.right ||
      pointer.y < bounds.top || pointer.y >= bounds.bottom) return []
    return targetInColumn(args)
  }

  function keyboardMove(event: KeyboardEvent<HTMLButtonElement>, deal: Deal) {
    if (locked || pointer !== undefined || (keyboard && keyboard.id !== deal.id)) return
    const drop = event.key === ' ' || event.key === 'Enter'
    if (drop) {
      event.preventDefault()
      if (keyboard) {
        nextFocus.current = deal.id
        setKeyboard(undefined)
        void save(keyboard)
      } else {
        setKeyboard({ id: deal.id, stage: deal.stage, position: deal.position })
      }
      return
    }
    if (!keyboard) return
    if (event.key === 'Escape' || event.key === 'Tab') {
      if (event.key === 'Escape') event.preventDefault()
      setKeyboard(undefined)
      return
    }
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(event.key)) return
    event.preventDefault()
    const stageShift = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0
    const stageIndex = stages.indexOf(keyboard.stage) + stageShift
    const stage = stages[stageIndex] ?? keyboard.stage
    const last = columnDeals(board.deals, stage, deal.id).length
    const offset = event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0
    const position = event.key === 'Home' ? 0 : event.key === 'End' ? last
      : Math.min(last, Math.max(0, keyboard.position + offset))
    setKeyboard({ id: deal.id, stage, position })
    document.getElementById(`stage-heading-${stageIndex}`)?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' })
  }

  function stack(stage: Stage): ReactNode {
    const column = columnDeals(board.deals, stage)
    const remaining = columnDeals(board.deals, stage, proposal?.id)
    const at = proposal?.stage === stage ? proposal.position : -1
    const before = remaining[at]?.id
    return <>
      {column.map((deal) => <div key={deal.id} className="stack-item">
        <Insertion active={before === deal.id} />
        <DealCard deal={deal} today={today} blocked={locked || Boolean(keyboard)}
          moving={pointer === deal.id || keyboard?.id === deal.id} onKey={keyboardMove} register={register} />
      </div>)}
      <div className="stack-end">
        <Insertion active={at === remaining.length} />
        <DropTarget target={{ stage, edge: 'last' }} className="target-end" />
      </div>
    </>
  }

  return <>
    <PageHeader title="Pipeline"
      subtitle={<p className="board-count muted">{openCount} open {openCount === 1 ? 'deal' : 'deals'} · {board.deals.length} total</p>}
      action={<AddRecord kind="deals" onSaved={reload} disabled={locked || Boolean(keyboard) || pointer !== undefined} showIcon />} />
    <div className="board-summary" aria-label="Pipeline totals">
      <div><span>Open pipeline</span><MoneyAmount cents={board.totals.open_value_cents} /></div>
      <div><span>Expected revenue</span><MoneyAmount cents={board.totals.expected_cents} /></div>
      <span className="board-status" role="status">{pending ? 'Saving move…' : loading ? 'Refreshing…' : ''}</span>
    </div>
    {failure && <div className="move-error" role="alert">
      {failure.message} <button disabled={locked} onClick={() => void save(failure.move)}>Retry move</button>
    </div>}
    <p id="move-instructions" className="sr-only">
      Press Space or Enter to lift or drop. Use Left and Right to change stage and Up and Down to change position. Press Escape to cancel.
    </p>
    <div className="sr-only" role="status">
      {keyboard && `${keyboard.stage}, position ${keyboard.position + 1}`}
    </div>
    <DndContext sensors={sensors} collisionDetection={detectDrop}
      onDragStart={({ active }) => setPointer(Number(active.id))}
      onDragOver={(event) => setHighlight(pointerMove(event))}
      onDragCancel={() => { setPointer(undefined); setHighlight(undefined) }}
      onDragEnd={(event) => {
        const move = pointerMove(event)
        setPointer(undefined)
        setHighlight(undefined)
        if (move) void save(move)
      }}>
      <div ref={scrollArea} className="board-scroll" role="region" aria-label="Pipeline board" tabIndex={0}>
        <div className="board">
          {stages.map((stage, index) => {
            const totals = board.totals.stages[stage]
            return <StageColumn key={stage} stage={stage} index={index}>
              <div className="stage-header">
                <div className="stage-heading">
                  <h2 id={`stage-heading-${index}`}>{stage}</h2>
                  <span className="stage-count number" aria-label={`${totals.count} deals`}>{totals.count}</span>
                </div>
                <strong className="stage-total number">{money(totals.value_cents)}</strong>
                <p className="stage-expected">{totals.expected_cents === null
                  ? 'Closed deals' : <><span className="number">{money(totals.expected_cents)}</span> expected</>}</p>
                <DropTarget target={{ stage, edge: 'first' }} className="target-end" />
              </div>
              <div className="deal-stack" role="list" aria-label={`${stage} deals`}>{stack(stage)}</div>
              <AddRecord kind="deals" defaultStage={stage} onSaved={reload} disabled={locked || Boolean(keyboard) || pointer !== undefined}
                className="column-add" showIcon />
            </StageColumn>
          })}
        </div>
      </div>
      <DragOverlay dropAnimation={null}>
        {active && <article className="deal-card overlay-card" aria-hidden="true"><CardContent deal={active} today={today} overlay /></article>}
      </DragOverlay>
    </DndContext>
  </>
}

export function Pipeline() {
  const resource = useResource<Board>('/pipeline')
  return resource.data
    ? <BoardView saved={resource.data} onSaved={resource.replace} reload={resource.reload} loading={Boolean(resource.loading)} />
    : <><PageHeader title="Pipeline" /><LoadState error={resource.error} retry={resource.reload} /></>
}
