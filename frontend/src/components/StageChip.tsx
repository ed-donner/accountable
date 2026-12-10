import { STAGE, type Stage } from '../lib/stages'

export function StageChip({ stage }: { stage: Stage }) {
  const { label, color, ink } = STAGE[stage]
  return (
    <span className="chip" style={{ background: color, color: ink }}>
      {label}
    </span>
  )
}
