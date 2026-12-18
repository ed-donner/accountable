import { useFormat } from '../i18n/useFormat'
import { useT } from '../i18n/useT'

/** A small ring in the stage color, filled to the probability, with the percentage inside. */
export function ProbabilityRing({ percent, color, size = 38 }: { percent: number; color: string; size?: number }) {
  const { t } = useT()
  const format = useFormat()
  const shown = format.percent(percent / 100)
  const r = size / 2 - 4
  const c = 2 * Math.PI * r
  const mid = size / 2
  return (
    <svg width={size} height={size} role="img" aria-label={t('ring.label', { percent: shown })} className="ring">
      <circle cx={mid} cy={mid} r={r} fill="none" stroke="var(--faint)" strokeWidth={4} />
      {percent > 0 && (
        <circle
          cx={mid}
          cy={mid}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={4}
          strokeLinecap="round"
          strokeDasharray={`${(c * percent) / 100} ${c}`}
          transform={`rotate(-90 ${mid} ${mid})`}
        />
      )}
      <text
        x={mid}
        y={mid + 3.5}
        textAnchor="middle"
        fontSize={9.5}
        fontWeight={600}
        fill="var(--ink)"
        fontFamily="JetBrains Mono"
      >
        {shown}
      </text>
    </svg>
  )
}
