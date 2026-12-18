/** Types matching backend/schemas.py. Dates are `YYYY-MM-DD`, date-times `YYYY-MM-DDTHH:MM:SS`, both local. */
import type { ActivityType, Stage, Status } from '../lib/stages'

export type Ref = { id: number; name: string }

/** Who added a record and who last changed it, by the name they had then. */
export type Who = { added_by: string; changed_by: string | null }

export type OrganizationIn = { name: string; website: string; industry: string; notes: string }
export type Organization = OrganizationIn &
  Who & {
    id: number
    created_at: string
    contact_count: number
    deal_count: number
    open_deal_count: number
    open_value: number
  }
export type OrganizationDetail = Organization & { contacts: Contact[]; deals: Deal[] }

export type ContactIn = {
  name: string
  email: string
  phone: string
  job_title: string
  organization_id: number | null
  status: Status
}
export type Contact = ContactIn & Who & { id: number; organization_name: string | null; created_at: string }
export type ContactList = { items: Contact[]; counts: Record<'all' | Status, number> }
export type ContactDetail = Contact & { deals: Deal[]; activity_count: number; deal_count: number }

export type DealIn = {
  name: string
  organization_id: number
  contact_id: number | null
  stage: Stage
  value: number
  probability: number | null
  close_date: string | null
}
export type Deal = Who & {
  id: number
  name: string
  organization_id: number
  organization_name: string
  contact_id: number | null
  contact_name: string | null
  stage: Stage
  value: number
  probability: number
  expected_revenue: number
  close_date: string
  position: number
  late: boolean
  days_late: number
  created_at: string
}
export type DealDetail = Deal & { activity_count: number }

export type ActivityIn = {
  type: ActivityType
  contact_id?: number | null
  deal_id?: number | null
  description: string
  happened_at: string | null
  follow_up_date: string | null
  done?: boolean
}
export type ActivityUpdate = Partial<Omit<ActivityIn, 'contact_id' | 'deal_id'>>
export type Activity = Required<ActivityIn> & Who & { id: number; happened_at: string }

export type TimelineEntry = {
  kind: 'activity' | 'stage_change'
  id: number
  at: string
  type: ActivityType | null
  description: string | null
  follow_up_date: string | null
  done: boolean
  follow_up_state: 'overdue' | 'upcoming' | null
  /** Who added and last changed an activity. Stage changes have neither. */
  added_by: string | null
  changed_by: string | null
  from_stage: Stage | null
  to_stage: Stage | null
  contact: Ref | null
  deal: Ref | null
}

export type FollowUp = {
  id: number
  type: ActivityType
  description: string
  follow_up_date: string
  days_late: number
  contact: Ref | null
  deal: Ref | null
}

export type Dashboard = {
  today: string
  summary: {
    revenue_this_month: number
    revenue_last_month: number
    open_value: number
    open_count: number
    expected_revenue: number
    win_rate: number | null
    won_12_months: number
    lost_12_months: number
  }
  months: { month: string; revenue: number; won: number; lost: number }[]
  funnel: { stage: Stage; value: number }[]
  open_stages: { stage: Stage; count: number; value: number; expected_revenue: number }[]
  follow_ups: { overdue: FollowUp[]; upcoming: FollowUp[] }
  recent: TimelineEntry[]
}
