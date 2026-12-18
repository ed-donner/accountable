import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, test, vi, type MockInstance } from 'vitest'
import type { Dashboard as Data } from '../api/types'
import { OPEN_STAGES, FUNNEL_STAGES } from '../lib/stages'
import { mockApi, renderAt } from '../test/render'
import Dashboard from './Dashboard'

const data: Data = {
  today: '2026-12-09',
  summary: {
    revenue_this_month: 42000,
    revenue_last_month: 30000,
    open_value: 150000,
    open_count: 3,
    expected_revenue: 60000,
    win_rate: 0.5,
    won_12_months: 4,
    lost_12_months: 4,
  },
  months: Array.from({ length: 12 }, (_, i) => ({
    month: `2026-${String(i + 1).padStart(2, '0')}`,
    revenue: 1000 * i,
    won: i % 3,
    lost: i % 2,
  })),
  funnel: FUNNEL_STAGES.map((stage) => ({ stage, value: 1000 })),
  open_stages: OPEN_STAGES.map((stage) => ({ stage, count: 1, value: 1000, expected_revenue: 500 })),
  follow_ups: {
    overdue: [
      {
        id: 5,
        type: 'call',
        description: 'Call about renewal',
        follow_up_date: '2026-12-01',
        days_late: 8,
        contact: { id: 7, name: 'Ada Lovelace' },
        deal: null,
      },
    ],
    upcoming: [],
  },
  recent: [],
}

let errors: MockInstance
beforeEach(() => {
  errors = vi.spyOn(console, 'error')
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(400)
})
afterEach(() => {
  expect(errors).not.toHaveBeenCalled()
  vi.restoreAllMocks()
})

describe('Dashboard page', () => {
  test('shows today and the dashboard panels once loaded', async () => {
    mockApi({ 'GET /api/dashboard': data })
    renderAt(<Dashboard />)

    expect(await screen.findByText('Wed, Dec 9, 2026')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeInTheDocument()
    expect(screen.getByText('Call about renewal')).toBeInTheDocument()
    expect(screen.getAllByTestId('figure')[0]).toHaveTextContent('$42,000')
  })

  test('shows only the header while the dashboard fails to load', async () => {
    const fetch = mockApi({})
    renderAt(<Dashboard />)

    await vi.waitFor(() => expect(fetch).toHaveBeenCalled())
    expect(screen.getByRole('heading', { name: 'Dashboard' })).toBeInTheDocument()
    expect(screen.queryAllByTestId('figure')).toEqual([])
  })

  test('New deal opens the deal form, and Cancel closes it', async () => {
    mockApi({
      'GET /api/dashboard': data,
      'GET /api/organizations': [],
      'GET /api/contacts': { items: [], counts: { all: 0, lead: 0, qualified: 0, customer: 0 } },
    })
    renderAt(<Dashboard />)
    const user = userEvent.setup()

    await user.click(screen.getByRole('button', { name: 'New deal' }))
    const dialog = await screen.findByRole('dialog', { name: 'New deal' })
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})
