import { ArrowRight, FileText, Mail, Phone } from 'lucide-react'
import type { ActivityType } from '../lib/stages'

const ICONS = { call: Phone, email: Mail, note: FileText }

/** The icon for an activity type, or an arrow for a stage change. */
export function TypeIcon({ type, size = 14 }: { type: ActivityType | 'stage'; size?: number }) {
  const Icon = type === 'stage' ? ArrowRight : ICONS[type]
  return <Icon size={size} strokeWidth={1.75} aria-label={type === 'stage' ? 'Stage change' : type} />
}
