import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, test, vi } from 'vitest'
import type { Contact, ContactList, Deal, Organization } from '../api/types'
import { mockApi, renderAt } from '../test/render'
import { DealForm } from './DealForm'

vi.mock('sonner', () => ({ toast: vi.fn() }))

const organization = (id: number, name: string): Organization => ({
  id,
  name,
  website: '',
  industry: '',
  notes: '',
  created_at: '2026-01-01T09:00:00',
  added_by: 'Dana Lee',
  changed_by: 'Dana Lee',
  contact_count: 0,
  deal_count: 0,
  open_deal_count: 0,
  open_value: 0,
})

const contact = (id: number, name: string, org: Organization | null): Contact => ({
  id,
  name,
  email: '',
  phone: '',
  job_title: '',
  organization_id: org?.id ?? null,
  organization_name: org?.name ?? null,
  status: 'lead',
  created_at: '2026-01-01T09:00:00',
  added_by: 'Dana Lee',
  changed_by: 'Dana Lee',
})

const acme = organization(1, 'Acme')
const globex = organization(2, 'Globex')
const contacts: ContactList = {
  items: [contact(10, 'Gina Globex', globex), contact(11, 'Anna Acme', acme)],
  counts: { all: 2, lead: 2, qualified: 0, customer: 0 },
}

const deal: Deal = {
  id: 5,
  name: 'Big order',
  organization_id: 1,
  organization_name: 'Acme',
  contact_id: 11,
  contact_name: 'Anna Acme',
  stage: 'proposal',
  value: 5000,
  probability: 60,
  expected_revenue: 3000,
  close_date: '2027-01-15',
  position: 0,
  late: false,
  days_late: 0,
  created_at: '2026-01-01T09:00:00',
  added_by: 'Dana Lee',
  changed_by: 'Dana Lee',
}

const lists = { 'GET /api/organizations': [acme, globex], 'GET /api/contacts': contacts }

afterEach(() => vi.restoreAllMocks())

function setup(props: Partial<Parameters<typeof DealForm>[0]> = {}, replies: Record<string, unknown> = {}) {
  const fetch = mockApi({ ...lists, ...replies })
  const onOpenChange = vi.fn()
  renderAt(<DealForm open onOpenChange={onOpenChange} {...props} />)
  return { user: userEvent.setup(), fetch, onOpenChange }
}

async function chooseOrganization(user: ReturnType<typeof userEvent.setup>, name: string) {
  await user.click(screen.getByLabelText(/^Organization/))
  await user.click(await screen.findByRole('option', { name }))
}

describe('DealForm', () => {
  test('creates a deal with the values entered', async () => {
    const saved = vi.fn(() => ({ ...deal, activity_count: 0 }))
    const { user, onOpenChange } = setup({}, { 'POST /api/deals': saved })
    expect(screen.getByRole('dialog', { name: 'New deal' })).toBeInTheDocument()
    await user.type(screen.getByLabelText(/^Name/), 'Website rebuild')
    await chooseOrganization(user, 'Globex')
    await user.type(screen.getByLabelText(/^Value/), '12000')
    await user.click(screen.getByRole('button', { name: 'Save' }))

    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false))
    expect(saved).toHaveBeenCalledWith({
      name: 'Website rebuild',
      organization_id: 2,
      contact_id: null,
      stage: 'new',
      value: 12000,
      probability: 10,
      close_date: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
    })
  })

  test('shows an error under each missing field and saves nothing', async () => {
    const { user, fetch } = setup()
    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect(screen.getByText('Enter a name.')).toBeInTheDocument()
    expect(screen.getByText('Choose an organization.')).toBeInTheDocument()
    expect(screen.getByText('Enter a whole number of dollars, from $0 to $1 trillion.')).toBeInTheDocument()
    expect(screen.getByLabelText(/^Name/)).toHaveAttribute('aria-invalid', 'true')
    expect(fetch).not.toHaveBeenCalledWith('/api/deals', expect.objectContaining({ method: 'POST' }))
  })

  test('rejects a probability over 100 and a missing close date', async () => {
    const { user } = setup({ deal })
    const probability = screen.getByLabelText('Probability (%)')
    await user.clear(probability)
    await user.type(probability, '150')
    await user.clear(screen.getByLabelText(/^Close date/))
    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect(screen.getByText('Enter a percentage from 0 to 100.')).toBeInTheDocument()
    expect(screen.getByText('Choose a close date.')).toBeInTheDocument()
  })

  test('choosing a stage sets its default probability', async () => {
    const { user } = setup({ defaults: { stage: 'qualified' } })
    expect(screen.getByLabelText('Probability (%)')).toHaveValue('25')
    await user.selectOptions(screen.getByLabelText('Stage'), 'Negotiation')
    expect(screen.getByLabelText('Probability (%)')).toHaveValue('75')
  })

  test('lists the chosen organization’s contacts first', async () => {
    const { user } = setup({ defaults: { organization_id: 1 } })
    await waitFor(() => expect(screen.getByLabelText(/^Organization/)).toHaveTextContent('Acme'))
    await user.click(screen.getByLabelText('Main contact'))
    const options = within(await screen.findByRole('listbox')).getAllByRole('option')
    expect(options.map((o) => o.textContent)).toEqual(['No contact', 'Anna AcmeAcme', 'Gina GlobexGlobex'])
    expect(screen.getByText('This organization')).toBeInTheDocument()
  })

  test('edits a deal, keeping its values', async () => {
    const saved = vi.fn(() => ({ ...deal, activity_count: 0 }))
    const { user, onOpenChange } = setup({ deal }, { 'PUT /api/deals/5': saved })
    expect(screen.getByRole('dialog', { name: 'Edit deal' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Save' }))
    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false))
    expect(saved).toHaveBeenCalledWith({
      name: 'Big order',
      organization_id: 1,
      contact_id: 11,
      stage: 'proposal',
      value: 5000,
      probability: 60,
      close_date: '2027-01-15',
    })
  })

  test('a failed save shows the API’s message and stays open', async () => {
    const { user, fetch, onOpenChange } = setup({ deal })
    await waitFor(() => expect(screen.getByLabelText(/^Organization/)).toHaveTextContent('Acme'))
    fetch.mockResolvedValueOnce(
      new Response(JSON.stringify({ detail: 'That organization doesn’t exist.' }), { status: 400 }),
    )
    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('That organization doesn’t exist.')
    expect(onOpenChange).not.toHaveBeenCalled()
  })
})
