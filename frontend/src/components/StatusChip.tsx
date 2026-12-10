import { STATUS, type Status } from '../lib/stages'

export function StatusChip({ status }: { status: Status }) {
  const { label, color, ink } = STATUS[status]
  return (
    <span className="chip" style={{ background: color, color: ink }}>
      {label}
    </span>
  )
}
