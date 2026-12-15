import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { toast } from 'sonner'
import { afterEach, describe, expect, test, vi } from 'vitest'
import type { ContactDetail, DealDetail, Organization } from '../api/types'
import { mockApi, renderAt } from '../test/render'
import { DeleteContact, DeleteDeal, DeleteOrganization } from './DeleteDialogs'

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
  contact_count: 2,
  deal_count: 0,
  open_deal_count: 0,
  open_value: 0,
}

const ada: ContactDetail = {
  id: 7,
  name: 'Ada Lovelace',
  email: '',
  phone: '',
  job_title: '',
  organization_id: null,
  organization_name: null,
  status: 'lead',
  created_at: '2026-01-01T09:00:00',
  added_by: 'Dana Lee',
  changed_by: 'Dana Lee',
  deals: [],
  activity_count: 3,
  deal_count: 1,
}

const bigOrder: DealDetail = {
  id: 5,
  name: 'Big order',
  organization_id: 1,
  organization_name: 'Acme',
  contact_id: null,
  contact_name: null,
  stage: 'new',
  value: 1000,
  probability: 10,
  expected_revenue: 100,
  close_date: '2027-01-15',
  position: 0,
  late: false,
  days_late: 0,
  created_at: '2026-01-01T09:00:00',
  added_by: 'Dana Lee',
  changed_by: 'Dana Lee',
  activity_count: 0,
}

afterEach(() => vi.restoreAllMocks())

function callbacks() {
  return { onClose: vi.fn(), onDeleted: vi.fn(), user: userEvent.setup() }
}

describe('DeleteOrganization', () => {
  test('says what happens to its contacts, then deletes it', async () => {
    const remove = vi.fn(() => undefined)
    mockApi({ 'DELETE /api/organizations/1': remove })
    const { onClose, onDeleted, user } = callbacks()
    renderAt(<DeleteOrganization organization={acme} onClose={onClose} onDeleted={onDeleted} />)
    expect(screen.getByRole('alertdialog', { name: 'Delete organization' })).toHaveTextContent(
      'Delete Acme? Its 2 contacts will be kept, with no organization.',
    )
    await user.click(screen.getByRole('button', { name: 'Delete' }))
    await waitFor(() => expect(onDeleted).toHaveBeenCalled())
    expect(remove).toHaveBeenCalled()
    expect(onClose).toHaveBeenCalledWith(false)
    expect(toast).toHaveBeenCalledWith('Organization deleted')
  })

  test('refuses while it has deals, offering only Close', async () => {
    const { onClose, user } = callbacks()
    renderAt(<DeleteOrganization organization={{ ...acme, deal_count: 1 }} onClose={onClose} />)
    expect(screen.getByRole('alertdialog', { name: 'Can’t delete organization' })).toHaveTextContent(
      'Acme has 1 deal. Move or delete them before deleting Acme.',
    )
    expect(screen.queryByRole('button', { name: 'Delete' })).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Close' }))
    expect(onClose).toHaveBeenCalled()
  })
})

describe('DeleteContact', () => {
  test('says what happens to their activities and deals, then deletes them', async () => {
    const remove = vi.fn(() => undefined)
    mockApi({ 'GET /api/contacts/7': ada, 'DELETE /api/contacts/7': remove })
    const { onClose, onDeleted, user } = callbacks()
    renderAt(<DeleteContact id={7} onClose={onClose} onDeleted={onDeleted} />)
    expect(await screen.findByRole('alertdialog', { name: 'Delete contact' })).toHaveTextContent(
      'Delete Ada Lovelace? Their 3 activities will be deleted. Their 1 deal will be kept, with no main contact.',
    )
    await user.click(screen.getByRole('button', { name: 'Delete' }))
    await waitFor(() => expect(onDeleted).toHaveBeenCalled())
    expect(remove).toHaveBeenCalled()
    expect(toast).toHaveBeenCalledWith('Contact deleted')
  })

  test('a failed delete shows the API’s message and stays open', async () => {
    const fetch = mockApi({ 'GET /api/contacts/7': ada })
    const { onClose, onDeleted, user } = callbacks()
    renderAt(<DeleteContact id={7} onClose={onClose} onDeleted={onDeleted} />)
    const button = await screen.findByRole('button', { name: 'Delete' })
    fetch.mockResolvedValueOnce(new Response('', { status: 500 }))
    await user.click(button)
    expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong. Try again.')
    expect(onDeleted).not.toHaveBeenCalled()
    expect(onClose).not.toHaveBeenCalled()
  })
})

describe('DeleteDeal', () => {
  test('says its stage history goes too, then deletes it', async () => {
    const remove = vi.fn(() => undefined)
    mockApi({ 'GET /api/deals/5': bigOrder, 'DELETE /api/deals/5': remove })
    const { onClose, onDeleted, user } = callbacks()
    renderAt(<DeleteDeal id={5} onClose={onClose} onDeleted={onDeleted} />)
    expect(await screen.findByRole('alertdialog', { name: 'Delete deal' })).toHaveTextContent(
      'Delete Big order? Its stage history will be deleted.',
    )
    await user.click(screen.getByRole('button', { name: 'Delete' }))
    await waitFor(() => expect(onDeleted).toHaveBeenCalled())
    expect(remove).toHaveBeenCalled()
    expect(toast).toHaveBeenCalledWith('Deal deleted')
  })
})
