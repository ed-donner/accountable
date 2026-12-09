import type { ActivityType, StageId, StatusId } from '../lib/stages'

export interface Organization {
  id: number
  name: string
  website: string | null
  industry: string | null
  notes: string | null
  contact_count?: number
  deal_count?: number
  open_value?: number
  created_at: string
  updated_at: string
}

export interface OrganizationDetail extends Organization {
  contacts: Contact[]
  deals: Deal[]
}

export interface Contact {
  id: number
  name: string
  email: string | null
  phone: string | null
  job_title: string | null
  organization_id: number | null
  organization_name: string | null
  status: StatusId
  created_at: string
  updated_at: string
}

export interface ContactDetail extends Contact {
  deals: Deal[]
}

export interface Deal {
  id: number
  name: string
  organization_id: number | null
  organization_name: string | null
  contact_id: number | null
  contact_name: string | null
  stage: StageId
  value: number
  probability: number
  expected_value: number
  close_date: string | null
  position: number
  is_late: boolean
  created_at: string
  updated_at: string
}

export interface Activity {
  id: number
  type: ActivityType
  description: string
  occurred_at: string
  contact_id: number | null
  contact_name: string | null
  deal_id: number | null
  deal_name: string | null
  follow_up_date: string | null
  done: boolean
  system: boolean
}

export type StatusCounts = Record<StatusId, number>

export interface OrganizationImpact {
  contacts: number
  deals: number
}
export interface ContactImpact {
  activities_deleted: number
  activities_kept: number
  deals_unlinked: number
}
export interface DealImpact {
  activities: number
}

export interface Meta {
  stages: { id: StageId; label: string; probability: number; open: boolean; order: number }[]
  statuses: { id: StatusId; label: string }[]
  activity_types: { id: 'note' | 'call' | 'email'; label: string }[]
}
