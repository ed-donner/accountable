// Réglages de dnd-kit : quelle place vise la carte, à la souris comme au clavier.
import {
  type Announcements,
  type ClientRect,
  type CollisionDetection,
  type KeyboardCoordinateGetter,
  type ScreenReaderInstructions,
  type UniqueIdentifier,
  closestCenter,
} from '@dnd-kit/core'
import type { Stage } from '../api/client'
import { STAGES } from '../lib/stages'

const COLUMN = 'column:'
export const columnId = (stage: Stage) => `${COLUMN}${stage}`
export const isColumnId = (id: UniqueIdentifier) => String(id).startsWith(COLUMN)

const centerX = (rect: ClientRect) => rect.left + rect.width / 2
const centerY = (rect: ClientRect) => rect.top + rect.height / 2

/**
 * D'abord la colonne, sous le pointeur ou sous la carte ; ensuite, dans cette colonne, la carte
 * la plus proche. Une colonne vide est visée elle-même. En dehors du tableau, rien n'est visé.
 */
export const detectCollision: CollisionDetection = (args) => {
  const { droppableContainers, droppableRects, pointerCoordinates, collisionRect } = args
  const x = pointerCoordinates?.x ?? centerX(collisionRect)
  const column = droppableContainers.find(({ id }) => {
    const rect = isColumnId(id) ? droppableRects.get(id) : undefined
    if (!rect || x < rect.left || x > rect.right) return false
    return !pointerCoordinates || (pointerCoordinates.y >= rect.top && pointerCoordinates.y <= rect.bottom)
  })
  if (!column) return []
  const cards = droppableContainers.filter(
    ({ id, data }) => !isColumnId(id) && columnId(data.current?.stage as Stage) === column.id,
  )
  return cards.length > 0 ? closestCenter({ ...args, droppableContainers: cards }) : [{ id: column.id }]
}

/** Flèches : d'une carte à l'autre dans la colonne, ou vers la colonne voisine à la même hauteur. */
export const keyboardCoordinates: KeyboardCoordinateGetter = (event, { context }) => {
  const { over, collisionRect, droppableContainers, droppableRects } = context
  const vertical = { ArrowUp: -1, ArrowDown: 1 }[event.code]
  const horizontal = { ArrowLeft: -1, ArrowRight: 1 }[event.code]
  if ((!vertical && !horizontal) || !over || !collisionRect) return undefined
  event.preventDefault()

  const stage = over.data.current?.stage as Stage
  const cardsOf = (target: Stage) =>
    droppableContainers
      .getEnabled()
      .filter(({ id, data }) => !isColumnId(id) && data.current?.stage === target)
      .flatMap(({ id }) => droppableRects.get(id) ?? [])
      .toSorted((a, b) => a.top - b.top)
  /** Aligne le centre de la carte déplacée sur une hauteur donnée. */
  const at = (left: number, center: number) => ({ x: left, y: center - collisionRect.height / 2 })

  const cards = cardsOf(stage)
  const index = cards.findIndex((rect) => rect.top === over.rect.top)
  if (vertical) {
    const next = cards[index + vertical]
    return next && at(next.left, centerY(next))
  }

  const target = STAGES[STAGES.findIndex(({ id }) => id === stage) + horizontal!]?.id
  const column = target && droppableRects.get(columnId(target))
  if (!column) return undefined
  const neighbours = cardsOf(target)
  const left = column.left + (column.width - collisionRect.width) / 2
  const same = neighbours[Math.max(index, 0)]
  if (same) return at(left, centerY(same))
  const last = neighbours.at(-1)
  return last ? at(left, last.bottom + collisionRect.height / 2) : at(left, centerY(column))
}

export const instructions: ScreenReaderInstructions = {
  draggable:
    'Appuyez sur Espace pour prendre la carte, déplacez-la avec les flèches, puis appuyez sur Espace pour la déposer ou sur Échap pour annuler.',
}

/** Annonces pour les lecteurs d'écran. `describe` décrit une cible : une carte ou une colonne. */
export const announcements = (
  nameOf: (id: UniqueIdentifier) => string,
  describe: (id: UniqueIdentifier) => string,
): Announcements => ({
  onDragStart: ({ active }) => `${nameOf(active.id)} est prise.`,
  onDragOver: ({ active, over }) => (over ? `${nameOf(active.id)} : ${describe(over.id)}.` : undefined),
  onDragEnd: ({ active, over }) =>
    over ? `${nameOf(active.id)} est déposée, ${describe(over.id)}.` : `${nameOf(active.id)} n'a pas bougé.`,
  onDragCancel: ({ active }) => `Déplacement annulé. ${nameOf(active.id)} n'a pas bougé.`,
})
