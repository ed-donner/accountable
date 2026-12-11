import { HEX } from '../lib/stages'

/** A small ring in the stage color, filled to the probability, with the percentage inside. */
export function ProbabilityRing({ percent, color, size = 38 }: { percent: number; color: string; size?: number }) {
  const r = size / 2 - 4
  const c = 2 * Math.PI * r
  const mid = size / 2
  return (
    <svg width={size} height={size} role="img" aria-label={`${percent}% probability`} className="ring">
      <circle cx={mid} cy={mid} r={r} fill="none" stroke={HEX.faint} strokeWidth={4} />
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
        fill={HEX.midnight}
        fontFamily="JetBrains Mono"
      >
        {percent}%
      </text>
    </svg>
  )
}
