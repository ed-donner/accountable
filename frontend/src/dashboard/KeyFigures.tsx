import type { DashboardData } from '../api/client'
import { formatTotal } from '../lib/format'

export function KeyFigures({ figures }: { figures: DashboardData['key_figures'] }) {
  const items = [
    ['Gagné ce mois-ci', formatTotal(figures.won_value_cents)],
    ['Affaires gagnées ce mois-ci', figures.won_count],
    ['Pipeline ouvert', formatTotal(figures.open_value_cents)],
    ["Chiffre d'affaires attendu", formatTotal(figures.expected_value_cents)],
  ]
  return (
    <dl className="key-figures">
      {items.map(([label, value]) => (
        <div key={label} className="panel">
          <dt>{label}</dt>
          <dd className="num">{value}</dd>
        </div>
      ))}
    </dl>
  )
}
