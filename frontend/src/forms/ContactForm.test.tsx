import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, test, vi } from 'vitest'
import type { Contact, Organization } from '../api/types'
import { mockApi, renderAt } from '../test/render'
import { ContactForm } from './ContactForm'

vi.mock('sonner', () => ({ toast: vi.fn() }))

const acme: Organization = {
  id: 1,
  name: 'Acme',
  website: '',
  industry: '',
  notes: '',
  created_at: '2026-01-01T09:00:00',
  added_by: 'Dana Lee',
  changed_by: 'Dana Lee',
  contact_count: 1,
  deal_count: 0,
  open_deal_count: 0,
  open_value: 0,
}

const ada: Contact = {
  id: 7,
  name: 'Ada Lovelace',
  email: 'ada@acme.com',
  phone: '555-0100',
  job_title: 'CTO',
  organization_id: 1,
  organization_name: 'Acme',
  status: 'qualified',
  created_at: '2026-01-01T09:00:00',
  added_by: 'Dana Lee',
  changed_by: 'Dana Lee',
}

afterEach(() => vi.restoreAllMocks())

function setup(props: Partial<Parameters<typeof ContactForm>[0]> = {}, replies: Record<string, unknown> = {}) {
  const fetch = mockApi({ 'GET /api/organizations': [acme], ...replies })
  const onOpenChange = vi.fn()
  renderAt(<ContactForm open onOpenChange={onOpenChange} {...props} />)
  return { user: userEvent.setup(), fetch, onOpenChange }
}

describe('ContactForm', () => {
  test('creates a contact with the values entered', async () => {
    const saved = vi.fn(() => ({ ...ada, deals: [], activity_count: 0, deal_count: 0 }))
    const { user, onOpenChange } = setup({}, { 'POST /api/contacts': saved })
    expect(screen.getByRole('dialog', { name: 'New contact' })).toBeInTheDocument()
    await user.type(screen.getByLabelText(/^Name/), 'Grace Hopper')
    await user.type(screen.getByLabelText('Email'), 'grace@navy.mil')
    await user.type(screen.getByLabelText('Phone'), '555-0199')
    await user.type(screen.getByLabelText('Job title'), 'Admiral')
    await user.selectOptions(screen.getByLabelText('Status'), 'Customer')
    await user.click(screen.getByLabelText('Organization'))
    await user.click(await screen.findByRole('option', { name: 'Acme' }))
    await user.click(screen.getByRole('button', { name: 'Save' }))

    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false))
    expect(saved).toHaveBeenCalledWith({
      name: 'Grace Hopper',
      email: 'grace@navy.mil',
      phone: '555-0199',
      job_title: 'Admiral',
      organization_id: 1,
      status: 'customer',
    })
  })

  test('requires a name and a valid email', async () => {
    const { user, fetch } = setup()
    await user.type(screen.getByLabelText('Email'), 'not-an-email')
    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect(screen.getByText('Enter a name.')).toBeInTheDocument()
    expect(screen.getByText('Enter an email address like name@example.com.')).toBeInTheDocument()
    expect(screen.getByLabelText('Email')).toHaveAttribute('aria-invalid', 'true')
    expect(fetch).not.toHaveBeenCalledWith('/api/contacts', expect.anything())
  })

  test('a new contact from an organization starts linked to it', async () => {
    setup({ organizationId: 1 })
    await waitFor(() => expect(screen.getByLabelText('Organization')).toHaveTextContent('Acme'))
  })

  test('edits a contact, sending only the fields a contact takes', async () => {
    const saved = vi.fn(() => ({ ...ada, deals: [], activity_count: 0, deal_count: 0 }))
    const { user, onOpenChange } = setup({ contact: ada }, { 'PUT /api/contacts/7': saved })
    expect(screen.getByRole('dialog', { name: 'Edit contact' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Save' }))
    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false))
    expect(saved).toHaveBeenCalledWith({
      name: 'Ada Lovelace',
      email: 'ada@acme.com',
      phone: '555-0100',
      job_title: 'CTO',
      organization_id: 1,
      status: 'qualified',
    })
  })
})
