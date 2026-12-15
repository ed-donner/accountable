import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, test, vi, type MockInstance } from 'vitest'
import type { Deal, DealDetail } from '../api/types'
import { mockApi, renderAt } from '../test/render'
import Deals from './Deals'

const deal = (fields: Partial<Deal>): Deal => ({
  id: 1,
  name: 'Deal',
  organization_id: 10,
  organization_name: 'Acme',
  contact_id: null,
  contact_name: null,
  stage: 'new',
  value: 1000,
  probability: 10,
  expected_revenue: 100,
  close_date: '2026-12-20',
  position: 0,
  late: false,
  days_late: 0,
  created_at: '2026-11-01T09:00:00',
  added_by: 'Dana Lee',
  changed_by: 'Dana Lee',
  ...fields,
})

const deals = [
  deal({ id: 1, name: 'Website rebuild', stage: 'proposal', value: 50000, expected_revenue: 25000, probability: 50 }),
  deal({
    id: 2,
    name: 'Support plan',
    organization_id: 11,
    organization_name: 'Globex',
    contact_id: 7,
    contact_name: 'Ada Lovelace',
    close_date: '2026-11-30',
    late: true,
    days_late: 11,
  }),
]

const detail = (d: Deal, activity_count = 2): DealDetail => ({ ...d, activity_count })

const names = () =>
  screen
    .getAllByRole('row')
    .slice(1)
    .map((r) => within(r).getAllByRole('cell')[0].textContent)

let errors: MockInstance
beforeEach(() => {
  errors = vi.spyOn(console, 'error')
})
afterEach(() => {
  expect(errors).not.toHaveBeenCalled()
  vi.restoreAllMocks()
})

describe('Deals', () => {
  test('lists deals by close date with links, values and a late marker', async () => {
    mockApi({ 'GET /api/deals': deals })
    renderAt(<Deals />, { path: '/deals' })

    expect(await screen.findByText('2 deals')).toBeInTheDocument()
    expect(names()).toEqual(['Support plan', 'Website rebuild'])
    expect(screen.getByRole('link', { name: 'Support plan' })).toHaveAttribute('href', '/deals/2')
    expect(screen.getByRole('link', { name: 'Globex' })).toHaveAttribute('href', '/organizations/11')
    expect(screen.getByRole('link', { name: 'Ada Lovelace' })).toHaveAttribute('href', '/contacts/7')
    const late = screen.getByRole('row', { name: /Support plan/ })
    expect(within(late).getByText('Late')).toBeInTheDocument()
    expect(within(late).getByText('Nov 30, 2026')).toBeInTheDocument()
    const rebuild = screen.getByRole('row', { name: /Website rebuild/ })
    expect(within(rebuild).getByText('$50,000')).toBeInTheDocument()
    expect(within(rebuild).getByText('50%')).toBeInTheDocument()
    expect(within(rebuild).getByText('$25,000')).toBeInTheDocument()
  })

  test('sorts by stage in pipeline order', async () => {
    mockApi({ 'GET /api/deals': deals })
    renderAt(<Deals />, { path: '/deals' })
    const user = userEvent.setup()

    await screen.findByText('2 deals')
    await user.click(within(screen.getByRole('columnheader', { name: /Stage/ })).getByRole('button'))
    expect(names()).toEqual(['Support plan', 'Website rebuild'])
    await user.click(within(screen.getByRole('columnheader', { name: /Stage/ })).getByRole('button'))
    expect(names()).toEqual(['Website rebuild', 'Support plan'])
  })

  test('search matches name, organization and contact; number columns sort', async () => {
    mockApi({ 'GET /api/deals': deals })
    renderAt(<Deals />, { path: '/deals' })
    const user = userEvent.setup()

    const search = await screen.findByRole('searchbox', { name: 'Search deals' })
    await user.type(search, 'ada')
    expect(names()).toEqual(['Support plan'])
    await user.clear(search)
    await user.type(search, 'acme')
    expect(names()).toEqual(['Website rebuild'])
    await user.clear(search)
    await user.type(search, 'rebuild')
    expect(names()).toEqual(['Website rebuild'])
    await user.clear(search)

    await user.click(within(screen.getByRole('columnheader', { name: /^Value/ })).getByRole('button'))
    expect(names()).toEqual(['Support plan', 'Website rebuild'])
    await user.click(within(screen.getByRole('columnheader', { name: /Probability/ })).getByRole('button'))
    expect(names()).toEqual(['Support plan', 'Website rebuild'])
  })

  test('shows the empty state with no deals', async () => {
    mockApi({ 'GET /api/deals': [] })
    renderAt(<Deals />, { path: '/deals' })

    expect(await screen.findByText('No deals yet')).toBeInTheDocument()
    expect(screen.getByText('0 deals')).toBeInTheDocument()
  })

  test('clicking a row opens the deal', async () => {
    mockApi({ 'GET /api/deals': deals })
    const router = renderAt(<Deals />, { path: '/deals' })
    const user = userEvent.setup()

    await user.click(within(await screen.findByRole('row', { name: /Website rebuild/ })).getByText('$50,000'))
    expect(router.state.location.pathname).toBe('/deals/1')
  })

  test('New deal opens an empty form that checks required fields', async () => {
    const created = vi.fn(() => detail(deals[0]))
    mockApi({
      'GET /api/deals': deals,
      'GET /api/organizations': [],
      'GET /api/contacts': { items: [], counts: { all: 0, lead: 0, qualified: 0, customer: 0 } },
      'POST /api/deals': created,
    })
    renderAt(<Deals />, { path: '/deals' })
    const user = userEvent.setup()

    await user.click(await screen.findByRole('button', { name: 'New deal' }))
    const dialog = await screen.findByRole('dialog', { name: 'New deal' })
    await user.click(within(dialog).getByRole('button', { name: 'Save' }))
    expect(within(dialog).getByText('Enter a name.')).toBeInTheDocument()
    expect(created).not.toHaveBeenCalled()
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  test('Edit opens the form with the deal and saves it', async () => {
    const saved = vi.fn((body: unknown) => ({ ...detail(deals[0]), ...(body as object) }))
    mockApi({
      'GET /api/deals': deals,
      'GET /api/organizations': [],
      'GET /api/contacts': { items: [], counts: { all: 0, lead: 0, qualified: 0, customer: 0 } },
      'PUT /api/deals/1': saved,
    })
    renderAt(<Deals />, { path: '/deals' })
    const user = userEvent.setup()

    const row = await screen.findByRole('row', { name: /Website rebuild/ })
    await user.click(within(row).getByRole('button', { name: 'Actions' }))
    await user.click(await screen.findByRole('menuitem', { name: 'Edit' }))
    const dialog = await screen.findByRole('dialog', { name: 'Edit deal' })
    const name = within(dialog).getByLabelText(/Name/)
    expect(name).toHaveValue('Website rebuild')
    await user.clear(name)
    await user.type(name, 'Website relaunch')
    await user.click(within(dialog).getByRole('button', { name: 'Save' }))

    await vi.waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(saved).toHaveBeenCalledWith(expect.objectContaining({ name: 'Website relaunch', organization_id: 10 }))
  })

  test('Delete asks first, then deletes through the API', async () => {
    const removed = vi.fn(() => undefined)
    mockApi({ 'GET /api/deals': deals, 'GET /api/deals/2': detail(deals[1], 3), 'DELETE /api/deals/2': removed })
    renderAt(<Deals />, { path: '/deals' })
    const user = userEvent.setup()

    const row = await screen.findByRole('row', { name: /Support plan/ })
    await user.click(within(row).getByRole('button', { name: 'Actions' }))
    await user.click(await screen.findByRole('menuitem', { name: 'Delete' }))
    const dialog = await screen.findByRole('alertdialog', { name: 'Delete deal' })
    expect(dialog).toHaveTextContent('Delete Support plan? Its 3 activities and its stage history will be deleted.')
    await user.click(within(dialog).getByRole('button', { name: 'Delete' }))

    await vi.waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    expect(removed).toHaveBeenCalled()
  })
})
