import { dollarAmount, type Cents } from '../features/deals/api'

export function MoneyAmount({ cents }: { cents: Cents }) {
  return <strong className="number money-amount">{dollarAmount(cents)} <small>USD</small></strong>
}
