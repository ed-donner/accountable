import {
  closestCorners,
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
  type UniqueIdentifier,
} from '@dnd-kit/core'
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable'
import { useQueryClient } from '@tanstack/react-query'
import { Plus } from 'lucide-react'
import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { keys, moveDeal, useDeals } from '../api/queries'
import type { Deal } from '../api/types'
import { PageHeader } from '../components/PageHeader'
import { DealForm } from '../forms/DealForm'
import { useFormat } from '../i18n/useFormat'
import { useT } from '../i18n/useT'
import { STAGE, STAGES, type Stage } from '../lib/stages'
import {
  boardDeals,
  boardTotals,
  buildBoard,
  columnTotals,
  findStage,
  moveCard,
  type Board,
} from '../pipeline/boardMath'
import { announcementsFor, instructionsFor } from '../pipeline/announcements'
import { Column } from '../pipeline/Column'
import { CardFace } from '../pipeline/DealCard'
import '../pipeline/pipeline.css'

const NONE: Deal[] = []

/** The stage a droppable id belongs to: a column, or the column holding that card. */
function stageOf(board: Board, id: UniqueIdentifier): Stage | undefined {
  return typeof id === 'string' && id.startsWith('column:') ? (id.slice(7) as Stage) : findStage(board, Number(id))
}

export default function Pipeline() {
  const { t } = useT()
  const { money } = useFormat()
  const { data: deals = NONE } = useDeals()
  const client = useQueryClient()
  const saved = useMemo(() => buildBoard(deals), [deals])
  const [draft, setDraft] = useState<Board | null>(null)
  const [activeId, setActiveId] = useState<number | null>(null)
  const [adding, setAdding] = useState<Stage | null>(null)
  const board = draft ?? saved
  const totals = boardTotals(saved)
  const active = activeId === null ? undefined : deals.find((d) => d.id === activeId)

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
      keyboardCodes: { start: ['Space'], cancel: ['Escape'], end: ['Space'] },
    }),
  )

  const start = ({ active }: DragStartEvent) => {
    setActiveId(Number(active.id))
    setDraft(saved)
  }

  // Moving into another column during the drag, so that column makes room for the card.
  const over = ({ active, over }: DragOverEvent) => {
    if (!draft || !over) return
    const id = Number(active.id)
    const from = findStage(draft, id)
    const to = stageOf(draft, over.id)
    if (!from || !to || from === to) return
    const overIndex = draft[to].findIndex((d) => d.id === over.id)
    const below =
      active.rect.current.translated && active.rect.current.translated.top > over.rect.top + over.rect.height / 2
    const index = overIndex < 0 ? draft[to].length : overIndex + (below ? 1 : 0)
    setDraft(moveCard(draft, id, to, index))
  }

  const end = async ({ active, over }: DragEndEvent) => {
    const id = Number(active.id)
    const current = draft ?? saved
    setActiveId(null)
    setDraft(null)
    const to = findStage(current, id)
    if (!over || !to) return
    const overIndex = current[to].findIndex((d) => d.id === over.id)
    const index = overIndex >= 0 ? overIndex : current[to].findIndex((d) => d.id === id)
    const from = findStage(saved, id)!
    if (from === to && saved[from].findIndex((d) => d.id === id) === index) return

    // A refresh still under way from an earlier drop would overwrite this one.
    await client.cancelQueries({ queryKey: keys.deals })
    const previous = client.getQueryData<Deal[]>(keys.deals)
    client.setQueryData(keys.deals, boardDeals(moveCard(saved, id, to, index)))
    try {
      await moveDeal(id, to, index)
    } catch {
      // Put the card back at once, then refetch: a later drop may have saved since.
      client.setQueryData(keys.deals, previous)
      toast.error(t('pipeline.moveFailed'))
    }
    await client.invalidateQueries()
  }

  const cancel = () => {
    setActiveId(null)
    setDraft(null)
  }

  return (
    <>
      <PageHeader title={t('page.pipeline')}>
        <div className="pipeline-totals">
          <span>
            <span className="label">{t('pipeline.openPipeline')}</span>
            <span className="mono" data-testid="open-value">
              {money(totals.value)}
            </span>
          </span>
          <span>
            <span className="label">{t('pipeline.expectedRevenue')}</span>
            <span className="mono" data-testid="open-expected">
              {money(totals.expected)}
            </span>
          </span>
        </div>
        <button type="button" className="btn" onClick={() => setAdding('new')}>
          <Plus size={16} /> {t('deal.new')}
        </button>
      </PageHeader>
      <div className="board-scroll">
        <div className="strip band">
          {STAGES.map((stage) => {
            const column = columnTotals(saved[stage])
            return (
              <div key={stage} className="tile" data-testid={`tile-${stage}`}>
                <div className="tile-top">
                  <span>
                    <span
                      className={`dot${stage === 'negotiation' ? ' outlined' : ''}`}
                      style={{ background: STAGE[stage].color }}
                    />
                    {t(`stage.${stage}`)} · <span data-testid="count">{column.count}</span>
                  </span>
                  <button
                    type="button"
                    className="tile-add"
                    aria-label={t('pipeline.newDealIn', { stage: t(`stage.${stage}`) })}
                    onClick={() => setAdding(stage)}
                  >
                    <Plus size={14} />
                  </button>
                </div>
                <div className="tile-value" data-testid="value">
                  {money(column.value)}
                </div>
                <div className="tile-expected" data-testid="expected">
                  {t('pipeline.expected', { value: money(column.expected) })}
                </div>
              </div>
            )
          })}
        </div>
        <DndContext
          sensors={sensors}
          collisionDetection={closestCorners}
          onDragStart={start}
          onDragOver={over}
          onDragEnd={end}
          onDragCancel={cancel}
          accessibility={{
            announcements: announcementsFor(t, {
              nameOf: (id) => deals.find((d) => d.id === Number(id))?.name ?? '',
              stageOf: (id) => stageOf(board, id),
            }),
            screenReaderInstructions: instructionsFor(t),
          }}
        >
          <div className="board">
            {STAGES.map((stage) => (
              <Column key={stage} stage={stage} deals={board[stage]} />
            ))}
          </div>
          {/* The tilt is on the inner card, so dnd-kit measures the untilted wrapper. */}
          <DragOverlay>
            {active && (
              <div>
                <CardFace deal={draftDeal(board, active)} floating />
              </div>
            )}
          </DragOverlay>
        </DndContext>
      </div>
      {adding && <DealForm open onOpenChange={() => setAdding(null)} defaults={{ stage: adding }} />}
    </>
  )
}

/** The dragged deal as it is on the draft board, with its new stage's probability. */
function draftDeal(board: Board, deal: Deal): Deal {
  const stage = findStage(board, deal.id)
  return (stage && board[stage].find((d) => d.id === deal.id)) || deal
}
