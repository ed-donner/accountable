import { request } from '../../api'

export const activityTypes = ['Note', 'Call', 'Email'] as const
export type ManualType = typeof activityTypes[number]
export type ActivityOwner = 'contacts' | 'deals'

export interface Activity {
  id: number
  contact_id: number | null
  deal_id: number | null
  owner_name: string
  type: ManualType | 'Stage change'
  description: string
  occurred_at: string
  follow_up_date: string | null
  completed: boolean
}

export function ownerPath(activity: Activity) {
  return activity.deal_id !== null ? `/deals/${activity.deal_id}` : `/contacts/${activity.contact_id}`
}

export function completeFollowUp(activity: Activity) {
  return request<Activity>(`/activities/${activity.id}/complete`, 'POST')
}
