import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, test, vi } from 'vitest'
import type { Organization } from '../api/types'
import { mockApi, renderAt } from '../test/render'
import { OrganizationForm } from './OrganizationForm'

vi.mock('sonner', () => ({ toast: vi.fn() }))

const organization = (id: number, name: string, industry: string): Organization => ({
  id,
  name,
  website: 'acme.com',
  industry,
  notes: 'Long-standing client',
  created_at: '2026-01-01T09:00:00',
  added_by: 'Dana Lee',
  changed_by: 'Dana Lee',
  contact_count: 0,
  deal_count: 0,
  open_deal_count: 0,
  open_value: 0,
})

const acme = organization(1, 'Acme', 'Retail')
const lists = { 'GET /api/organizations': [acme, organization(2, 'Globex', 'Energy'), organization(3, 'Initech', '')] }

afterEach(() => vi.restoreAllMocks())

function setup(props: Partial<Parameters<typeof OrganizationForm>[0]> = {}, replies: Record<string, unknown> = {}) {
  const fetch = mockApi({ ...lists, ...replies })
  const onOpenChange = vi.fn()
  renderAt(<OrganizationForm open onOpenChange={onOpenChange} {...props} />)
  return { user: userEvent.setup(), fetch, onOpenChange }
}

describe('OrganizationForm', () => {
  test('creates an organization with the values entered', async () => {
    const saved = vi.fn(() => ({ ...acme, contacts: [], deals: [] }))
    const { user, onOpenChange } = setup({}, { 'POST /api/organizations': saved })
    expect(screen.getByRole('dialog', { name: 'New organization' })).toBeInTheDocument()
    await user.type(screen.getByLabelText(/^Name/), 'Umbrella')
    await user.type(screen.getByLabelText('Website'), 'umbrella.com')
    await user.type(screen.getByLabelText('Industry'), 'Pharma')
    await user.type(screen.getByLabelText('Notes'), 'Met at a fair')
    await user.click(screen.getByRole('button', { name: 'Save' }))

    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false))
    expect(saved).toHaveBeenCalledWith({
      name: 'Umbrella',
      website: 'umbrella.com',
      industry: 'Pharma',
      notes: 'Met at a fair',
    })
  })

  test('suggests the industries already in use, sorted', async () => {
    setup()
    const suggestions = () => [...document.querySelectorAll('#industries option')].map((o) => o.getAttribute('value'))
    await waitFor(() => expect(suggestions()).toEqual(['Energy', 'Retail']))
  })

  test('requires a name', async () => {
    const { user, fetch } = setup()
    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect(screen.getByText('Enter a name.')).toBeInTheDocument()
    expect(screen.getByLabelText(/^Name/)).toHaveAttribute('aria-invalid', 'true')
    expect(fetch).not.toHaveBeenCalledWith('/api/organizations', expect.objectContaining({ method: 'POST' }))
  })

  test('edits an organization, sending only the fields an organization takes', async () => {
    const saved = vi.fn(() => ({ ...acme, contacts: [], deals: [] }))
    const { user, onOpenChange } = setup({ organization: acme }, { 'PUT /api/organizations/1': saved })
    expect(screen.getByRole('dialog', { name: 'Edit organization' })).toBeInTheDocument()
    expect(screen.getByLabelText(/^Name/)).toHaveValue('Acme')
    await user.click(screen.getByRole('button', { name: 'Save' }))
    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false))
    expect(saved).toHaveBeenCalledWith({
      name: 'Acme',
      website: 'acme.com',
      industry: 'Retail',
      notes: 'Long-standing client',
    })
  })
})
