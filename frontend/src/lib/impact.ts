import type { ContactImpact, DealImpact, OrganizationImpact } from '../api/types'
import { plural } from './format'

/** What a delete does to linked records, in words (R43). */
export function organizationEffect(i: OrganizationImpact): string {
  if (!i.contacts && !i.deals) return 'It has no contacts or deals. This cannot be undone.'
  const parts = [i.contacts && plural(i.contacts, 'contact'), i.deals && plural(i.deals, 'deal')]
    .filter(Boolean)
    .join(' and ')
  return `Its ${parts} will be kept, with no organization.`
}

export function contactEffect(i: ContactImpact): string {
  const out: string[] = []
  out.push(
    i.activities_deleted
      ? `Their ${plural(i.activities_deleted, 'activity', 'activities')} will be deleted.`
      : 'They have no activities of their own.',
  )
  if (i.activities_kept)
    out.push(`${plural(i.activities_kept, 'activity', 'activities')} logged on deals will stay on those deals.`)
  if (i.deals_unlinked)
    out.push(
      `${i.deals_unlinked === 1 ? 'The deal' : `The ${i.deals_unlinked} deals`} where they're the main contact will be kept, with no main contact.`,
    )
  return out.join(' ')
}

export function dealEffect(i: DealImpact): string {
  return i.activities
    ? `Its ${plural(i.activities, 'activity', 'activities')}, including stage changes, will be deleted.`
    : 'It has no activities. This cannot be undone.'
}
