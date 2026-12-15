import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, test, vi, type MockInstance } from 'vitest'
import type { Contact, Deal, OrganizationDetail as Detail } from '../api/types'
import { mockApi, renderAt } from '../test/render'
import OrganizationDetail from './OrganizationDetail'

const contact: Contact = {
  id: 7,
  name: 'Ada Lovelace',
  email: 'ada@acme.com',
  phone: '',
  job_title: 'CTO',
  organization_id: 10,
  organization_name: 'Acme',
  status: 'customer',
  created_at: '2026-01-01T09:00:00',
  added_by: 'Dana Lee',
  changed_by: 'Dana Lee',
}

const deal: Deal = {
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
}

const org: Detail = {
  id: 10,
  name: 'Acme',
  website: 'acme.com',
  industry: 'Retail',
  notes: 'Prefers calls in the morning.',
  created_at: '2026-01-01T09:00:00',
  added_by: 'Dana Lee',
  changed_by: 'Dana Lee',
  contact_count: 1,
  deal_count: 1,
  open_deal_count: 1,
  open_value: 50000,
  contacts: [contact],
  deals: [deal],
}

const empty: Detail = {
  ...org,
  website: '',
  industry: '',
  notes: '',
  contact_count: 0,
  deal_count: 0,
  open_deal_count: 0,
  open_value: 0,
  contacts: [],
  deals: [],
}

const noContacts = { items: [], counts: { all: 0, lead: 0, qualified: 0, customer: 0 } }

function renderOrganization(replies: Record<string, unknown> = {}) {
  mockApi({ 'GET /api/organizations/10': org, ...replies })
  const router = renderAt(<OrganizationDetail />, { path: '/organizations/10', route: '/organizations/:id' })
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

describe('OrganizationDetail', () => {
  test('shows the details, notes, contacts and deals', async () => {
    renderOrganization()

    expect(await screen.findByRole('heading', { level: 1, name: 'Acme' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Organizations/ })).toHaveAttribute('href', '/organizations')
    expect(screen.getByRole('link', { name: 'acme.com' })).toHaveAttribute('href', 'https://acme.com')
    expect(screen.getAllByText('Retail')).toHaveLength(2)
    expect(screen.getByText('$50,000', { selector: 'dd' })).toBeInTheDocument()
    expect(screen.getByText('Prefers calls in the morning.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Ada Lovelace' })).toHaveAttribute('href', '/contacts/7')
    expect(screen.getByText('CTO')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Website rebuild' })).toHaveAttribute('href', '/deals/3')
    expect(screen.getByText('Late')).toBeInTheDocument()
  })

  test('shows who added it under the heading', async () => {
    renderOrganization()
    expect(await screen.findByText('Added by Dana Lee')).toBeInTheDocument()
  })

  test('shows placeholders when there is nothing to list', async () => {
    renderOrganization({ 'GET /api/organizations/10': empty })

    expect(await screen.findByText('No contacts yet.')).toBeInTheDocument()
    expect(screen.getByText('No deals yet.')).toBeInTheDocument()
    expect(screen.getAllByText('–')).toHaveLength(2)
    expect(screen.queryByText('Prefers calls in the morning.')).not.toBeInTheDocument()
  })

  test('clicking a contact row opens the contact', async () => {
    const { router, user } = renderOrganization()

    await user.click(await screen.findByText('CTO'))
    expect(router.state.location.pathname).toBe('/contacts/7')
  })

  test('clicking a deal row opens the deal', async () => {
    const { router, user } = renderOrganization()

    await user.click(await screen.findByText('$50,000', { selector: 'td' }))
    expect(router.state.location.pathname).toBe('/deals/3')
  })

  test('a missing organization says so and links back to the list', async () => {
    mockApi({})
    renderAt(<OrganizationDetail />, { path: '/organizations/99', route: '/organizations/:id' })

    expect(await screen.findByText('This organization doesn’t exist')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Back to the list' })).toHaveAttribute('href', '/organizations')
  })

  test('Edit saves the organization through the API', async () => {
    const saved = vi.fn((body: unknown) => ({ ...org, ...(body as object) }))
    const { user } = renderOrganization({ 'GET /api/organizations': [], 'PUT /api/organizations/10': saved })

    await user.click(await screen.findByRole('button', { name: 'Edit' }))
    const dialog = await screen.findByRole('dialog', { name: 'Edit organization' })
    const industry = within(dialog).getByLabelText('Industry')
    await user.clear(industry)
    await user.type(industry, 'Software')
    await user.click(within(dialog).getByRole('button', { name: 'Save' }))

    await vi.waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(saved).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'Acme',
        website: 'acme.com',
        industry: 'Software',
        notes: 'Prefers calls in the morning.',
      }),
    )
  })

  test('New contact saves a contact in this organization', async () => {
    const created = vi.fn((body: unknown) => ({ ...contact, ...(body as object) }))
    const { user } = renderOrganization({ 'GET /api/organizations': [], 'POST /api/contacts': created })

    await user.click(await screen.findByRole('button', { name: 'New contact' }))
    const dialog = await screen.findByRole('dialog', { name: 'New contact' })
    await user.type(within(dialog).getByLabelText(/Name/), 'Grace Hopper')
    await user.click(within(dialog).getByRole('button', { name: 'Save' }))

    await vi.waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(created).toHaveBeenCalledWith(expect.objectContaining({ name: 'Grace Hopper', organization_id: 10 }))
  })

  test('New deal saves a deal for this organization', async () => {
    const created = vi.fn((body: unknown) => ({ ...deal, activity_count: 0, ...(body as object) }))
    const { user } = renderOrganization({
      'GET /api/organizations': [],
      'GET /api/contacts': noContacts,
      'POST /api/deals': created,
    })

    await user.click(await screen.findByRole('button', { name: 'New deal' }))
    const dialog = await screen.findByRole('dialog', { name: 'New deal' })
    await user.type(within(dialog).getByLabelText(/Name/), 'Support plan')
    await user.type(within(dialog).getByLabelText(/Value/), '800')
    await user.click(within(dialog).getByRole('button', { name: 'Save' }))

    await vi.waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(created).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'Support plan', organization_id: 10, contact_id: null, value: 800 }),
    )
  })

  test('Delete is refused while the organization has deals', async () => {
    const { user } = renderOrganization()

    await user.click(await screen.findByRole('button', { name: 'Delete' }))
    const dialog = await screen.findByRole('alertdialog', { name: 'Can’t delete organization' })
    expect(dialog).toHaveTextContent('Acme has 1 deal. Move or delete them before deleting Acme.')
    await user.click(within(dialog).getByRole('button', { name: 'Close' }))
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  })

  test('Delete deletes an organization without deals and returns to the list', async () => {
    const removed = vi.fn(() => undefined)
    const { router, user } = renderOrganization({
      'GET /api/organizations/10': empty,
      'DELETE /api/organizations/10': removed,
    })

    await user.click(await screen.findByRole('button', { name: 'Delete' }))
    const dialog = await screen.findByRole('alertdialog', { name: 'Delete organization' })
    expect(dialog).toHaveTextContent('Delete Acme?')
    await user.click(within(dialog).getByRole('button', { name: 'Delete' }))

    await vi.waitFor(() => expect(router.state.location.pathname).toBe('/organizations'))
    expect(removed).toHaveBeenCalled()
  })
})
