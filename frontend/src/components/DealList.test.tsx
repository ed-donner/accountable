import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, test } from 'vitest'
import type { Deal } from '../api/types'
import { renderAt } from '../test/render'
import { DealList } from './DealList'

const deal = (fields: Partial<Deal>): Deal => ({
  id: 5,
  name: 'Big order',
  organization_id: 1,
  organization_name: 'Acme',
  contact_id: null,
  contact_name: null,
  stage: 'proposal',
  value: 12500,
  probability: 50,
  expected_revenue: 6250,
  close_date: '2027-01-15',
  position: 0,
  late: false,
  days_late: 0,
  created_at: '2026-01-01T09:00:00',
  added_by: 'Dana Lee',
  changed_by: 'Dana Lee',
  ...fields,
})

describe('DealList', () => {
  test('says when there are no deals', () => {
    renderAt(<DealList deals={[]} />)
    expect(screen.getByText('No deals yet.')).toBeInTheDocument()
  })

  test('shows each deal’s name, stage, value and close date, marking late ones', () => {
    renderAt(<DealList deals={[deal({}), deal({ id: 6, name: 'Old order', stage: 'new', late: true })]} />)
    const [onTime, late] = screen.getAllByRole('row').slice(1)
    expect(
      within(onTime)
        .getAllByRole('cell')
        .map((c) => c.textContent),
    ).toEqual(['Big order', 'Proposal', '$12,500', 'Jan 15, 2027'])
    expect(within(onTime).getByRole('link', { name: 'Big order' })).toHaveAttribute('href', '/deals/5')
    expect(within(late).getByText('Late')).toBeInTheDocument()
  })

  test('clicking anywhere on a row opens the deal', async () => {
    const router = renderAt(<DealList deals={[deal({})]} />)
    await userEvent.setup().click(screen.getByText('$12,500'))
    expect(router.state.location.pathname).toBe('/deals/5')
  })
})
