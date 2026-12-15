import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, test, vi, type MockInstance } from 'vitest'
import type { ContactDetail as Detail, Deal, TimelineEntry } from '../api/types'
import { mockApi, renderAt } from '../test/render'
import ContactDetail from './ContactDetail'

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
  close_date: '2026-12-30',
  position: 0,
  late: false,
  days_late: 0,
  created_at: '2026-10-01T09:00:00',
  added_by: 'Dana Lee',
  changed_by: 'Dana Lee',
}

const contact: Detail = {
  id: 7,
  name: 'Ada Lovelace',
  email: 'ada@acme.com',
  phone: '555-0100',
  job_title: 'CTO',
  organization_id: 10,
  organization_name: 'Acme',
  status: 'customer',
  created_at: '2026-01-01T09:00:00',
  added_by: 'Dana Lee',
  changed_by: 'Dana Lee',
  deals: [deal],
  activity_count: 2,
  deal_count: 1,
}

const timeline: TimelineEntry[] = [
  {
    kind: 'activity',
    id: 1,
    at: '2026-12-01T10:30:00',
    type: 'email',
    description: 'Sent the proposal',
    follow_up_date: null,
    done: false,
    follow_up_state: null,
    added_by: 'Dana Lee',
    changed_by: 'Dana Lee',
    from_stage: null,
    to_stage: null,
    contact: { id: 7, name: 'Ada Lovelace' },
    deal: { id: 3, name: 'Website rebuild' },
  },
]

const noContacts = { items: [], counts: { all: 0, lead: 0, qualified: 0, customer: 0 } }

function renderContact(replies: Record<string, unknown> = {}) {
  mockApi({ 'GET /api/contacts/7': contact, 'GET /api/contacts/7/timeline': timeline, ...replies })
  const router = renderAt(<ContactDetail />, { path: '/contacts/7', route: '/contacts/:id' })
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

describe('ContactDetail', () => {
  test('shows the contact details, deals and timeline', async () => {
    renderContact()

    expect(await screen.findByRole('heading', { level: 1, name: 'Ada Lovelace' })).toBeInTheDocument()
    expect(screen.getByText('Customer')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Contacts/ })).toHaveAttribute('href', '/contacts')
    expect(screen.getByRole('link', { name: 'Acme' })).toHaveAttribute('href', '/organizations/10')
    expect(screen.getByRole('link', { name: 'ada@acme.com' })).toHaveAttribute('href', 'mailto:ada@acme.com')
    expect(screen.getByText('CTO')).toBeInTheDocument()
    expect(screen.getByText('555-0100')).toBeInTheDocument()
    const deals = screen.getByRole('table')
    expect(within(deals).getByRole('link', { name: 'Website rebuild' })).toHaveAttribute('href', '/deals/3')
    const list = await screen.findByRole('list', { name: 'Timeline' })
    expect(within(list).getByText('Sent the proposal')).toBeInTheDocument()
    expect(within(list).getByRole('link', { name: 'Website rebuild' })).toHaveAttribute('href', '/deals/3')
  })

  test('shows who added it under the heading', async () => {
    renderContact()
    const [line] = await screen.findAllByText('Added by Dana Lee')
    expect(line.closest('.added-by-line')).not.toBeNull()
  })

  test('shows dashes and placeholders for missing details', async () => {
    renderContact({
      'GET /api/contacts/7': {
        ...contact,
        email: '',
        phone: '',
        job_title: '',
        organization_id: null,
        organization_name: null,
        deals: [],
      },
      'GET /api/contacts/7/timeline': [],
    })

    expect(await screen.findByText('No organization')).toBeInTheDocument()
    expect(screen.getAllByText('–')).toHaveLength(3)
    expect(screen.getByText('No deals yet.')).toBeInTheDocument()
    expect(await screen.findByText('Nothing here yet')).toBeInTheDocument()
  })

  test('a missing contact says so and links back to the list', async () => {
    mockApi({})
    renderAt(<ContactDetail />, { path: '/contacts/99', route: '/contacts/:id' })

    expect(await screen.findByText('This contact doesn’t exist')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Back to the list' })).toHaveAttribute('href', '/contacts')
  })

  test('Edit saves the contact through the API', async () => {
    const saved = vi.fn((body: unknown) => ({ ...contact, ...(body as object) }))
    const { user } = renderContact({ 'GET /api/organizations': [], 'PUT /api/contacts/7': saved })

    await user.click(await screen.findByRole('button', { name: 'Edit' }))
    const dialog = await screen.findByRole('dialog', { name: 'Edit contact' })
    const title = within(dialog).getByLabelText('Job title')
    await user.clear(title)
    await user.type(title, 'CEO')
    await user.click(within(dialog).getByRole('button', { name: 'Save' }))

    await vi.waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(saved).toHaveBeenCalledWith(expect.objectContaining({ name: 'Ada Lovelace', job_title: 'CEO' }))
  })

  test('Log activity posts an activity on this contact', async () => {
    const logged = vi.fn((body: unknown) => ({ id: 9, ...(body as object) }))
    const { user } = renderContact({ 'POST /api/activities': logged })

    await user.click(await screen.findByRole('button', { name: 'Log activity' }))
    const dialog = await screen.findByRole('dialog', { name: 'Log activity' })
    await user.type(within(dialog).getByLabelText(/Description/), 'Called about renewal')
    await user.click(within(dialog).getByRole('button', { name: 'Save' }))

    await vi.waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(logged).toHaveBeenCalledWith(expect.objectContaining({ contact_id: 7, description: 'Called about renewal' }))
  })

  test('New deal saves a deal for this contact and their organization', async () => {
    const created = vi.fn((body: unknown) => ({ ...deal, activity_count: 0, ...(body as object) }))
    const { user } = renderContact({
      'GET /api/organizations': [],
      'GET /api/contacts': noContacts,
      'POST /api/deals': created,
    })

    await user.click(await screen.findByRole('button', { name: 'New deal' }))
    const dialog = await screen.findByRole('dialog', { name: 'New deal' })
    await user.type(within(dialog).getByLabelText(/Name/), 'Support plan')
    await user.type(within(dialog).getByLabelText(/Value/), '1200')
    await user.click(within(dialog).getByRole('button', { name: 'Save' }))

    await vi.waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(created).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'Support plan', organization_id: 10, contact_id: 7, value: 1200 }),
    )
  })

  test('Delete confirms, deletes and returns to the contacts list', async () => {
    const removed = vi.fn(() => undefined)
    const { router, user } = renderContact({ 'DELETE /api/contacts/7': removed })

    await user.click(await screen.findByRole('button', { name: 'Delete' }))
    const dialog = await screen.findByRole('alertdialog', { name: 'Delete contact' })
    expect(dialog).toHaveTextContent('Their 2 activities will be deleted. Their 1 deal will be kept')
    await user.click(within(dialog).getByRole('button', { name: 'Delete' }))

    await vi.waitFor(() => expect(router.state.location.pathname).toBe('/contacts'))
    expect(removed).toHaveBeenCalled()
  })
})
