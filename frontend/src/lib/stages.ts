/** Pipeline stages, contact statuses and activity types, with their labels and colors. */

export const STAGES = ['new', 'qualified', 'proposal', 'negotiation', 'won', 'lost'] as const
export type Stage = (typeof STAGES)[number]
export const OPEN_STAGES: Stage[] = ['new', 'qualified', 'proposal', 'negotiation']
export const FUNNEL_STAGES: Stage[] = ['new', 'qualified', 'proposal', 'negotiation', 'won']

type Look = { label: string; color: string; ink: string }

export const STAGE: Record<Stage, Look & { probability: number }> = {
  new: { label: 'New', color: 'var(--cerulean)', ink: '#fff', probability: 10 },
  qualified: { label: 'Qualified', color: 'var(--marigold)', ink: 'var(--midnight)', probability: 25 },
  proposal: { label: 'Proposal', color: 'var(--coral)', ink: 'var(--midnight)', probability: 50 },
  negotiation: { label: 'Negotiation', color: 'var(--midnight)', ink: '#fff', probability: 75 },
  won: { label: 'Won', color: 'var(--sea-green)', ink: 'var(--midnight)', probability: 100 },
  lost: { label: 'Lost', color: 'var(--sea-mist)', ink: 'var(--midnight)', probability: 0 },
}

/** Hex values for SVG and charts, where CSS variables can't always be used. */
export const HEX = {
  midnight: '#073B4C',
  muted: '#5E7F89',
  seaGreen: '#06D6A0',
  seaMist: '#CDD8DB',
  faint: '#E4EBED',
  cerulean: '#118AB2',
  raspberry: '#EF476F',
}

export const STAGE_HEX: Record<Stage, string> = {
  new: '#118AB2',
  qualified: '#FFC145',
  proposal: '#F78C6B',
  negotiation: '#073B4C',
  won: '#06D6A0',
  lost: '#CDD8DB',
}

export const isOpen = (stage: Stage) => OPEN_STAGES.includes(stage)

export const STATUSES = ['lead', 'qualified', 'customer'] as const
export type Status = (typeof STATUSES)[number]
export const STATUS: Record<Status, Look> = {
  lead: { label: 'Lead', color: 'var(--cerulean)', ink: '#fff' },
  qualified: { label: 'Qualified', color: 'var(--marigold)', ink: 'var(--midnight)' },
  customer: { label: 'Customer', color: 'var(--sea-green)', ink: 'var(--midnight)' },
}

export const ACTIVITY_TYPES = ['note', 'call', 'email'] as const
export type ActivityType = (typeof ACTIVITY_TYPES)[number]
export const ACTIVITY_LABEL: Record<ActivityType, string> = { note: 'Note', call: 'Call', email: 'Email' }
