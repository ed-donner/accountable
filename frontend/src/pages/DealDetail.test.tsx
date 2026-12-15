import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, test, vi, type MockInstance } from 'vitest'
import type { DealDetail as Detail, TimelineEntry } from '../api/types'
import { mockApi, renderAt } from '../test/render'
import DealDetail from './DealDetail'

const deal: Detail = {
  id: 3,
  name: 'Website rebuild',
  organization_id: 10,
  organization_name: 'Acme',
  contact_id: 7,
  contact_name: 'Ada Lovelace',
  stage: 'proposal',
  value: 50000,
  probability: 50,
  expected_revenue: 25000,
  close_date: '2026-11-30',
  position: 0,
  late: true,
  days_late: 9,
  created_at: '2026-10-01T09:00:00',
  added_by: 'Dana Lee',
  changed_by: 'Dana Lee',
  activity_count: 1,
}

const entry = (fields: Partial<TimelineEntry>): TimelineEntry => ({
  kind: 'activity',
  id: 1,
  at: '2026-12-01T10:30:00',
  type: 'call',
  description: null,
  follow_up_date: null,
  done: false,
  follow_up_state: null,
  added_by: 'Dana Lee',
  changed_by: 'Dana Lee',
  from_stage: null,
  to_stage: null,
  contact: null,
  deal: { id: 3, name: 'Website rebuild' },
  ...fields,
})

const timeline = [
  entry({ id: 1, description: 'Walked through the proposal' }),
  entry({ kind: 'stage_change', id: 2, type: null, from_stage: 'qualified', to_stage: 'proposal' }),
]

const noContacts = { items: [], counts: { all: 0, lead: 0, qualified: 0, customer: 0 } }

function renderDeal(replies: Record<string, unknown> = {}) {
  mockApi({ 'GET /api/deals/3': deal, 'GET /api/deals/3/timeline': timeline, ...replies })
  const router = renderAt(<DealDetail />, { path: '/deals/3', route: '/deals/:id' })
  return { router, user: userEvent.setup() }
}

let errors: MockInstance
beforeEach(() => {
  errors = vi.spyOn(console, 'error')
})
afterEach(() => {
  expect(errors).not.toHaveBeenCalled()
  vi.restoreAllMocks()
})

describe('DealDetail', () => {
  test('shows the deal details with links to its organization and contact', async () => {
    renderDeal()

    expect(await screen.findByRole('heading', { level: 1, name: 'Website rebuild' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Deals/ })).toHaveAttribute('href', '/deals')
    expect(screen.getByRole('link', { name: 'Acme' })).toHaveAttribute('href', '/organizations/10')
    expect(screen.getByRole('link', { name: 'Ada Lovelace' })).toHaveAttribute('href', '/contacts/7')
    expect(screen.getByText('$50,000')).toBeInTheDocument()
    expect(screen.getByText('50%')).toBeInTheDocument()
    expect(screen.getByText('$25,000')).toBeInTheDocument()
    expect(screen.getByText('Late')).toBeInTheDocument()
    expect(screen.getByText('Nov 30, 2026')).toBeInTheDocument()
  })

  test('shows the timeline of activities and stage changes', async () => {
    renderDeal()

    const list = await screen.findByRole('list', { name: 'Timeline' })
    expect(within(list).getByText('Walked through the proposal')).toBeInTheDocument()
    expect(within(list).getByText(/Moved from/)).toBeInTheDocument()
  })

  test('shows who added it under the heading', async () => {
    renderDeal()
    const [line] = await screen.findAllByText('Added by Dana Lee')
    expect(line.closest('.added-by-line')).not.toBeNull()
  })

  test('says when the deal has no main contact', async () => {
    renderDeal({ 'GET /api/deals/3': { ...deal, contact_id: null, contact_name: null, late: false } })

    expect(await screen.findByText('No main contact')).toBeInTheDocument()
    expect(screen.queryByText('Late')).not.toBeInTheDocument()
  })

  test('a missing deal says so and links back to the list', async () => {
    mockApi({})
    renderAt(<DealDetail />, { path: '/deals/99', route: '/deals/:id' })

    expect(await screen.findByText('This deal doesn’t exist')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Back to the list' })).toHaveAttribute('href', '/deals')
  })

  test('Edit saves the deal through the API', async () => {
    const saved = vi.fn((body: unknown) => ({ ...deal, ...(body as object) }))
    const { user } = renderDeal({
      'GET /api/organizations': [],
      'GET /api/contacts': noContacts,
      'PUT /api/deals/3': saved,
    })

    await user.click(await screen.findByRole('button', { name: 'Edit' }))
    const dialog = await screen.findByRole('dialog', { name: 'Edit deal' })
    const value = within(dialog).getByLabelText(/Value/)
    await user.clear(value)
    await user.type(value, '60000')
    await user.click(within(dialog).getByRole('button', { name: 'Save' }))

    await vi.waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(saved).toHaveBeenCalledWith(expect.objectContaining({ value: 60000, stage: 'proposal' }))
  })

  test('Log activity posts an activity on this deal', async () => {
    const logged = vi.fn((body: unknown) => ({ id: 9, ...(body as object) }))
    const { user } = renderDeal({ 'POST /api/activities': logged })

    await user.click(await screen.findByRole('button', { name: 'Log activity' }))
    const dialog = await screen.findByRole('dialog', { name: 'Log activity' })
    await user.type(within(dialog).getByLabelText(/Description/), 'Sent the contract')
    await user.click(within(dialog).getByRole('button', { name: 'Save' }))

    await vi.waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(logged).toHaveBeenCalledWith(expect.objectContaining({ deal_id: 3, description: 'Sent the contract' }))
  })

  test('Delete confirms, deletes and returns to the deals list', async () => {
    const removed = vi.fn(() => undefined)
    const { router, user } = renderDeal({ 'DELETE /api/deals/3': removed })

    await user.click(await screen.findByRole('button', { name: 'Delete' }))
    const dialog = await screen.findByRole('alertdialog', { name: 'Delete deal' })
    expect(dialog).toHaveTextContent('Delete Website rebuild? Its 1 activity and its stage history will be deleted.')
    await user.click(within(dialog).getByRole('button', { name: 'Delete' }))

    await vi.waitFor(() => expect(router.state.location.pathname).toBe('/deals'))
    expect(removed).toHaveBeenCalled()
  })

  test('Cancel on delete keeps the deal', async () => {
    const { router, user } = renderDeal()

    await user.click(await screen.findByRole('button', { name: 'Delete' }))
    const dialog = await screen.findByRole('alertdialog', { name: 'Delete deal' })
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }))

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/deals/3')
  })
})
