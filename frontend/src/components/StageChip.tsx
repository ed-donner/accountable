import { useT } from '../i18n/useT'
import { STAGE, type Stage } from '../lib/stages'

export function StageChip({ stage }: { stage: Stage }) {
  const { t } = useT()
  const { color, ink } = STAGE[stage]
  return (
    <span className="chip" style={{ background: color, color: ink }}>
      {t(`stage.${stage}`)}
    </span>
  )
}
