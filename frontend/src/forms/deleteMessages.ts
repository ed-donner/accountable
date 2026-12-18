/** The confirmation shown before each delete, saying what happens to linked records. */

import type { ActivityType } from '../lib/stages'
import type { Translate } from '../i18n/useT'

export type DeleteMessage = { message: string; refused?: boolean }

export function organizationMessage(
  t: Translate,
  name: string,
  dealCount: number,
  contactCount: number,
): DeleteMessage {
  if (dealCount > 0) {
    return { refused: true, message: t('error.organization_has_deals', { name, count: dealCount }) }
  }
  if (contactCount === 0) return { message: t('delete.confirm', { name }) }
  return { message: t('delete.organization.keepsContacts', { name, count: contactCount }) }
}

export function contactMessage(t: Translate, name: string, activityCount: number, dealCount: number): DeleteMessage {
  const parts = [t('delete.confirm', { name })]
  if (activityCount > 0) parts.push(t('delete.contact.activities', { count: activityCount }))
  if (dealCount > 0) parts.push(t('delete.contact.deals', { count: dealCount }))
  return { message: parts.join(' ') }
}

export function dealMessage(t: Translate, name: string, activityCount: number): DeleteMessage {
  if (activityCount === 0) return { message: t('delete.deal.history', { name }) }
  return { message: t('delete.deal.activitiesAndHistory', { name, count: activityCount }) }
}

export function activityMessage(t: Translate, type: ActivityType): DeleteMessage {
  return { message: t(`delete.activity.${type}`) }
}
