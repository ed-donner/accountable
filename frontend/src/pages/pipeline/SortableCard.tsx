import { useNavigate } from 'react-router'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import type { Deal } from '../../api/types'
import { Card } from './Card'

export function SortableCard({ deal }: { deal: Deal }) {
  const navigate = useNavigate()
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: deal.id,
    data: { stage: deal.stage },
  })
  return (
    <Card
      ref={setNodeRef}
      deal={deal}
      dragging={isDragging}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      {...attributes}
      {...listeners}
      aria-label={`${deal.name}. Press Space to move, Enter to open.`}
      onClick={() => navigate(`/deals/${deal.id}`)}
      onKeyDown={(e) => {
        listeners?.onKeyDown?.(e)
        if (e.key === 'Enter' && !e.defaultPrevented) navigate(`/deals/${deal.id}`)
      }}
    />
  )
}
