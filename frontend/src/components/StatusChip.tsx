import { useT } from '../i18n/useT'
import { STATUS, type Status } from '../lib/stages'

export function StatusChip({ status }: { status: Status }) {
  const { t } = useT()
  const { color, ink } = STATUS[status]
  return (
    <span className="chip" style={{ background: color, color: ink }}>
      {t(`status.${status}`)}
    </span>
  )
}
