import type { Announcements, ScreenReaderInstructions, UniqueIdentifier } from '@dnd-kit/core'
import type { Translate } from '../i18n/useT'
import type { Stage } from '../lib/stages'

type Lookup = {
  /** The deal's name for a draggable id. */
  nameOf: (id: UniqueIdentifier) => string
  /** The stage whose column holds, or is, a droppable id. */
  stageOf: (id: UniqueIdentifier) => Stage | undefined
}

/** What screen readers hear while a card is moved with the keyboard, in the chosen language. */
export function announcementsFor(t: Translate, { nameOf, stageOf }: Lookup): Announcements {
  const stageLabel = (id: UniqueIdentifier) => {
    const stage = stageOf(id)
    return stage ? t(`stage.${stage}`) : ''
  }
  return {
    onDragStart: ({ active }) => t('pipeline.pickedUp', { name: nameOf(active.id) }),
    onDragOver: ({ active, over }) =>
      over ? t('pipeline.movedTo', { name: nameOf(active.id), stage: stageLabel(over.id) }) : undefined,
    onDragEnd: ({ active, over }) =>
      over ? t('pipeline.droppedIn', { name: nameOf(active.id), stage: stageLabel(over.id) }) : undefined,
    onDragCancel: ({ active }) => t('pipeline.cancelled', { name: nameOf(active.id) }),
  }
}

export const instructionsFor = (t: Translate): ScreenReaderInstructions => ({ draggable: t('pipeline.instructions') })
