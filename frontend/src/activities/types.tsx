import { ArrowLeftRight, Mail, Phone, StickyNote } from 'lucide-react'
import type { Activity } from '../api/client'

export const ACTIVITY_TYPES = {
  note: { label: 'Note', Icon: StickyNote },
  call: { label: 'Appel', Icon: Phone },
  email: { label: 'E-mail', Icon: Mail },
  stage_change: { label: "Changement d'étape", Icon: ArrowLeftRight },
} as const

export function ActivityIcon({ type }: { type: Activity['type'] }) {
  const { Icon, label } = ACTIVITY_TYPES[type]
  return <Icon size={16} role="img" aria-label={label} />
}
