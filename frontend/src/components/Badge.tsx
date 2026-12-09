import { STAGE_COLORS, STAGE_LABELS, STATUS_COLORS, STATUS_LABELS, type StageId, type StatusId } from '../lib/stages'

export function StageBadge({ stage }: { stage: StageId }) {
  const c = STAGE_COLORS[stage]
  return (
    <span className="badge" style={{ background: c.bg, color: c.fg }}>
      {STAGE_LABELS[stage]}
    </span>
  )
}

export function StatusBadge({ status }: { status: StatusId }) {
  const c = STATUS_COLORS[status]
  return (
    <span className="badge" style={{ background: c.bg, color: c.fg }}>
      {STATUS_LABELS[status]}
    </span>
  )
}
