import { Link } from 'react-router-dom'
import { Details, PageHeader } from '../../components/layout'
import { RecordDetail } from '../../components/RecordDetail'
import { nameColumn, RecordTable } from '../../components/RecordTable'
import { formatDate, formatShortDate, useToday } from '../../dates'
import { Timeline } from '../activities/Timeline'
import { closeDate, isClosed, isOverdueDeal, money, probability, stages, type Deal } from './api'

export function DealDate({ deal, today, compact = false }: { deal: Deal; today: string; compact?: boolean }) {
  const date = closeDate(deal)
  if (compact && !date) return null
  return <span className="deal-date">
    <span className="muted">{isClosed(deal.stage) ? (compact ? 'Closed' : 'Actual') : 'Expected'}</span>
    {date ? <time dateTime={date} title={compact ? formatDate(date) : undefined}>
      {compact ? formatShortDate(date, today) : formatDate(date)}
    </time> : <span>—</span>}
    {isOverdueDeal(deal, today) && <span className="chip overdue-tag">Overdue</span>}
  </span>
}

export function useDealSpec() {
  const today = useToday()
  return {
    kind: 'deals' as const,
    columns: [
      nameColumn<Deal>('deals'),
      { id: 'organization', label: 'Organization', value: (row: Deal) => row.organization_name },
      { id: 'main_contact', label: 'Main contact', value: (row: Deal) => row.main_contact_name ?? '' },
      { id: 'stage', label: 'Stage', value: (row: Deal) => stages.indexOf(row.stage),
        search: (row: Deal) => row.stage,
        render: (row: Deal) => <span className={`chip stage-${stages.indexOf(row.stage)}`}>{row.stage}</span> },
      { id: 'value', label: 'Value', value: (row: Deal) => row.value_cents,
        search: (row: Deal) => money(row.value_cents),
        render: (row: Deal) => <span className="number">{money(row.value_cents)}</span> },
      { id: 'probability', label: 'Probability', value: (row: Deal) => row.probability_bps,
        search: (row: Deal) => probability(row.probability_bps),
        render: (row: Deal) => <span className="number">{probability(row.probability_bps)}</span> },
      { id: 'close_date', label: 'Close date', value: (row: Deal) => closeDate(row) ?? '',
        render: (row: Deal) => <DealDate deal={row} today={today} />,
        search: (row: Deal) => {
          const date = closeDate(row)
          return (isClosed(row.stage) ? 'Actual ' : 'Expected ') + (date ? formatDate(date) : '')
            + (isOverdueDeal(row, today) ? ' Overdue' : '')
        } },
    ],
  }
}

export function Deals() {
  const spec = useDealSpec()
  return <><PageHeader title="Deals" /><RecordTable spec={spec} /></>
}

export function DealDetail() {
  const today = useToday()
  return <RecordDetail<Deal> kind="deals" label="Deals">
    {(deal, revision) => <div className="detail-stack"><section className="panel">
      <h2>Deal details</h2>
      <Details fields={[
        ['Organization', <Link to={`/organizations/${deal.organization_id}`}>{deal.organization_name}</Link>],
        ['Main contact', deal.main_contact_id && <Link to={`/contacts/${deal.main_contact_id}`}>{deal.main_contact_name}</Link>],
        ['Stage', deal.stage],
        ['Value', <span className="number">{money(deal.value_cents)}</span>],
        ['Probability', <span className="number">{probability(deal.probability_bps)}</span>],
        ['Close date', <DealDate deal={deal} today={today} />],
      ]} />
    </section><Timeline key={`${deal.id}-${revision}`} owner="deals" id={deal.id} /></div>}
  </RecordDetail>
}
