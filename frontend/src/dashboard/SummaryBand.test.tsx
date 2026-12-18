import { screen } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import type { Dashboard } from '../api/types'
import { renderAt } from '../test/render'
import { SummaryBand } from './SummaryBand'

const summary: Dashboard['summary'] = {
  revenue_this_month: 15000,
  revenue_last_month: 10000,
  open_value: 80000,
  open_count: 1,
  expected_revenue: 32000,
  win_rate: 0.25,
  won_12_months: 3,
  lost_12_months: 9,
}

const stages: Dashboard['open_stages'] = [
  { stage: 'new', count: 1, value: 80000, expected_revenue: 8000 },
  { stage: 'negotiation', count: 0, value: 0, expected_revenue: 1_500_000 },
]

const figures = () => screen.getAllByTestId('figure').map((f) => [...f.children].map((c) => c.textContent))

describe('SummaryBand', () => {
  test('shows the four headline figures with their notes', () => {
    renderAt(<SummaryBand summary={summary} stages={stages} />)
    expect(figures()).toEqual([
      ['Revenue won this month', '$15,000', '▲ 50% from $10,000'],
      ['Open pipeline', '$80,000', '1 open deal'],
      ['Expected revenue', '$32,000', 'Value × probability'],
      ['Win rate, 12 months', '25%', '3 won, 9 lost'],
    ])
  })

  test('a drop in revenue points down, and plurals read right', () => {
    renderAt(<SummaryBand summary={{ ...summary, revenue_this_month: 5000, open_count: 2 }} stages={stages} />)
    expect(screen.getByText('▼ 50%')).toBeInTheDocument()
    expect(screen.getByText('2 open deals')).toBeInTheDocument()
  })

  test('expected revenue by stage links to the pipeline', () => {
    renderAt(<SummaryBand summary={summary} stages={stages} />)
    const link = screen.getByRole('link', { name: /Expected revenue by open stage/ })
    expect(link).toHaveAttribute('href', '/pipeline')
    expect(link).toHaveTextContent('New$8K')
    expect(link).toHaveTextContent('Negotiation$1.5M')
  })
})
