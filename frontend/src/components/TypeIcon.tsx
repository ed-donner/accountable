import { ArrowRight, FileText, Mail, Phone } from 'lucide-react'
import { useT } from '../i18n/useT'
import type { ActivityType } from '../lib/stages'

const ICONS = { call: Phone, email: Mail, note: FileText }

/** The icon for an activity type, or an arrow for a stage change. */
export function TypeIcon({ type, size = 14 }: { type: ActivityType | 'stage'; size?: number }) {
  const { t } = useT()
  const Icon = type === 'stage' ? ArrowRight : ICONS[type]
  const label = type === 'stage' ? t('timeline.stageChange') : t(`activity.${type}`)
  return <Icon size={size} strokeWidth={1.75} aria-label={label} />
}
