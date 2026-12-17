import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { screen, within } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, describe, expect, test, vi } from 'vitest'
import type { Dashboard as Data } from '../api/types'
import Dashboard from '../pages/Dashboard'
import { render } from '../test/render'

const months = Array.from({ length: 12 }, (_, i) => ({
  month: `2026-${String(i + 1).padStart(2, '0')}`,
  revenue: 0,
  won: 0,
  lost: 0,
}))

const empty: Data = {
  today: '2026-12-09',
  summary: {
    revenue_this_month: 0,
    revenue_last_month: 0,
    open_value: 0,
    open_count: 0,
    expected_revenue: 0,
    win_rate: null,
    won_12_months: 0,
    lost_12_months: 0,
  },
  months,
  funnel: (['new', 'qualified', 'proposal', 'negotiation', 'won'] as const).map((stage) => ({ stage, value: 0 })),
  open_stages: (['new', 'qualified', 'proposal', 'negotiation'] as const).map((stage) => ({
    stage,
    count: 0,
    value: 0,
    expected_revenue: 0,
  })),
  follow_ups: { overdue: [], upcoming: [] },
  recent: [],
}

afterEach(() => vi.restoreAllMocks())

describe('Dashboard', () => {
  test('renders with no data and logs no errors', async () => {
    const errors = vi.spyOn(console, 'error')
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(400)
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(JSON.stringify(empty), { status: 200 }))
    const router = createMemoryRouter([{ path: '/', element: <Dashboard /> }])
    render(
      <QueryClientProvider client={new QueryClient()}>
        <RouterProvider router={router} />
      </QueryClientProvider>,
    )

    expect(await screen.findByText('No follow-ups due this week.')).toBeInTheDocument()
    expect(screen.getAllByTestId('figure').map((f) => f.querySelector('.figure-value')?.textContent)).toEqual([
      '$0',
      '$0',
      '$0',
      '–',
    ])
    const funnel = within(screen.getByTestId('funnel'))
    expect(funnel.getByRole('img').getAttribute('aria-label')).toContain('New $0')
    expect(funnel.getAllByRole('cell').map((c) => c.textContent)).toEqual(['$0', '$0', '$0', '$0', '$0'])
    expect(document.querySelector('[data-testid="funnel"] svg')!.innerHTML).not.toMatch(/NaN|Infinity/)
    expect(errors).not.toHaveBeenCalled()
  })
})
