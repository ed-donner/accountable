import { Check, TriangleAlert } from 'lucide-react'
import type { ContactStatus, Stage } from '../api/client'
import { stageLabel, statusLabel } from '../lib/stages'

export const StageDot = ({ stage }: { stage: Stage }) => (
  <span className="stage-dot" data-stage={stage} aria-hidden>
    {stage === 'won' && <Check size={9} strokeWidth={4} />}
  </span>
)

export const StageBadge = ({ stage }: { stage: Stage }) => (
  <span className="stage">
    <StageDot stage={stage} />
    {stageLabel(stage)}
  </span>
)

export const OverdueBadge = () => (
  <span className="chip overdue">
    <TriangleAlert size={12} aria-hidden />
    En retard
  </span>
)

export const StatusBadge = ({ status }: { status: ContactStatus }) => (
  <span className={`chip status-${status}`}>{statusLabel(status)}</span>
)
