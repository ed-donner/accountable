import type { ContactStatus, Stage } from '../api/client'

// Même table que backend/app/stages.py ; e2e/deals.spec.ts compare les deux.
export const STAGES: { id: Stage; label: string; probability: number }[] = [
  { id: 'new', label: 'Nouvelle', probability: 10 },
  { id: 'qualified', label: 'Qualifiée', probability: 20 },
  { id: 'proposal', label: 'Proposition', probability: 40 },
  { id: 'negotiation', label: 'Négociation', probability: 60 },
  { id: 'won', label: 'Gagnée', probability: 100 },
  { id: 'lost', label: 'Perdue', probability: 0 },
]

export const isOpen = (stage: Stage) => stage !== 'won' && stage !== 'lost'
export const stageRank = (stage: Stage) => STAGES.findIndex(({ id }) => id === stage)
export const stageInfo = (stage: Stage) => STAGES[stageRank(stage)]!
export const stageLabel = (stage: Stage) => stageInfo(stage).label
export const closeDateLabel = (stage: Stage) => (isOpen(stage) ? 'Conclusion prévue' : 'Conclue le')

export const STATUSES: { id: ContactStatus; label: string; plural: string }[] = [
  { id: 'lead', label: 'Prospect', plural: 'Prospects' },
  { id: 'qualified', label: 'Qualifié', plural: 'Qualifiés' },
  { id: 'customer', label: 'Client', plural: 'Clients' },
]
export const statusRank = (status: ContactStatus) => STATUSES.findIndex(({ id }) => id === status)
export const statusLabel = (status: ContactStatus) => STATUSES[statusRank(status)]!.label
