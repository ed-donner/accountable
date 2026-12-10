// Colours for stages and statuses (§5.1). Order and probabilities come from /api/meta.
export type StageId = 'new' | 'qualified' | 'proposal' | 'negotiation' | 'won' | 'lost'
export type StatusId = 'lead' | 'qualified' | 'customer'
export type ActivityType = 'note' | 'call' | 'email' | 'stage_change' | 'status_change'

export interface Swatch {
  bg: string
  fg: string
}

const MIDNIGHT = '#073B4C'

export const STAGE_COLORS: Record<StageId, Swatch> = {
  new: { bg: '#CDD8DB', fg: MIDNIGHT },
  qualified: { bg: '#FFC145', fg: MIDNIGHT },
  proposal: { bg: '#F78C6B', fg: MIDNIGHT },
  negotiation: { bg: '#118AB2', fg: '#FFFFFF' },
  won: { bg: '#06D6A0', fg: MIDNIGHT },
  lost: { bg: '#A8BAC0', fg: MIDNIGHT },
}

export const STATUS_COLORS: Record<StatusId, Swatch> = {
  lead: { bg: '#118AB2', fg: '#FFFFFF' },
  qualified: { bg: '#FFC145', fg: MIDNIGHT },
  customer: { bg: '#06D6A0', fg: MIDNIGHT },
}

export const ACTIVITY_COLORS: Record<ActivityType, Swatch> = {
  note: { bg: '#FFC145', fg: MIDNIGHT },
  call: { bg: '#06D6A0', fg: MIDNIGHT },
  email: { bg: '#118AB2', fg: '#FFFFFF' },
  stage_change: { bg: '#CDD8DB', fg: MIDNIGHT },
  status_change: { bg: '#CDD8DB', fg: MIDNIGHT },
}

export const ACTIVITY_LABELS: Record<ActivityType, string> = {
  note: 'Note',
  call: 'Call',
  email: 'Email',
  stage_change: 'Stage change',
  status_change: 'Status change',
}

export const STAGE_IDS: StageId[] = ['new', 'qualified', 'proposal', 'negotiation', 'won', 'lost']
export const OPEN_STAGE_IDS: StageId[] = ['new', 'qualified', 'proposal', 'negotiation']
export const isOpenStage = (s: StageId) => OPEN_STAGE_IDS.includes(s)

export const STAGE_LABELS: Record<StageId, string> = {
  new: 'New',
  qualified: 'Qualified',
  proposal: 'Proposal',
  negotiation: 'Negotiation',
  won: 'Won',
  lost: 'Lost',
}

export const STATUS_LABELS: Record<StatusId, string> = { lead: 'Lead', qualified: 'Qualified', customer: 'Customer' }
export const STATUS_IDS: StatusId[] = ['lead', 'qualified', 'customer']
