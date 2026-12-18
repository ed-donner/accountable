/** Pipeline stages, contact statuses and activity types, with their colors. Their labels are in the catalog. */

export const STAGES = ['new', 'qualified', 'proposal', 'negotiation', 'won', 'lost'] as const
export type Stage = (typeof STAGES)[number]
export const OPEN_STAGES: Stage[] = ['new', 'qualified', 'proposal', 'negotiation']
export const FUNNEL_STAGES: Stage[] = ['new', 'qualified', 'proposal', 'negotiation', 'won']

type Look = { color: string; ink: string }

export const STAGE: Record<Stage, Look & { probability: number }> = {
  new: { color: 'var(--cerulean-fill)', ink: 'var(--on-fill)', probability: 10 },
  qualified: { color: 'var(--marigold)', ink: 'var(--midnight)', probability: 25 },
  proposal: { color: 'var(--coral)', ink: 'var(--midnight)', probability: 50 },
  negotiation: { color: 'var(--stage-negotiation)', ink: 'var(--on-fill)', probability: 75 },
  won: { color: 'var(--sea-green)', ink: 'var(--midnight)', probability: 100 },
  lost: { color: 'var(--sea-mist)', ink: 'var(--midnight)', probability: 0 },
}

export const isOpen = (stage: Stage) => OPEN_STAGES.includes(stage)

export const STATUSES = ['lead', 'qualified', 'customer'] as const
export type Status = (typeof STATUSES)[number]
export const STATUS: Record<Status, Look> = {
  lead: { color: 'var(--cerulean-fill)', ink: 'var(--on-fill)' },
  qualified: { color: 'var(--marigold)', ink: 'var(--midnight)' },
  customer: { color: 'var(--sea-green)', ink: 'var(--midnight)' },
}

export const ACTIVITY_TYPES = ['note', 'call', 'email'] as const
export type ActivityType = (typeof ACTIVITY_TYPES)[number]
