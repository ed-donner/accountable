import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, test, vi, type MockInstance } from 'vitest'
import type { Contact, ContactDetail, ContactList } from '../api/types'
import { mockApi, renderAt } from '../test/render'
import Contacts from './Contacts'

const contact = (fields: Partial<Contact>): Contact => ({
  id: 1,
  name: 'Contact',
  email: '',
  phone: '',
  job_title: '',
  organization_id: null,
  organization_name: null,
  status: 'lead',
  created_at: '2026-01-01T09:00:00',
  added_by: 'Dana Lee',
  changed_by: 'Dana Lee',
  ...fields,
})

const ada = contact({
  id: 1,
  name: 'Ada Lovelace',
  email: 'ada@acme.com',
  job_title: 'CTO',
  organization_id: 10,
  organization_name: 'Acme',
  status: 'customer',
})
const grace = contact({ id: 2, name: 'Grace Hopper', phone: '555-0100', status: 'lead' })

const counts = { all: 2, lead: 1, qualified: 0, customer: 1 }
const all: ContactList = { items: [grace, ada], counts }
const customers: ContactList = { items: [ada], counts }

const detail = (c: Contact, activity_count = 0, deal_count = 0): ContactDetail => ({
  ...c,
  deals: [],
  activity_count,
  deal_count,
})

const names = () =>
  screen
    .getAllByRole('row')
    .slice(1)
    .map((r) => within(r).getAllByRole('cell')[0].textContent)

async function openActions(name: string, item: 'Edit' | 'Delete') {
  const user = userEvent.setup()
  const row = await screen.findByRole('row', { name: new RegExp(name) })
  await user.click(within(row).getByRole('button', { name: 'Actions' }))
  await user.click(await screen.findByRole('menuitem', { name: item }))
  return user
}

let errors: MockInstance
beforeEach(() => {
  errors = vi.spyOn(console, 'error')
})
afterEach(() => {
  expect(errors).not.toHaveBeenCalled()
  vi.restoreAllMocks()
})

describe('Contacts', () => {
  test('lists contacts by name with their organization and status', async () => {
    mockApi({ 'GET /api/contacts': all })
    renderAt(<Contacts />, { path: '/contacts' })

    expect(await screen.findByText('2 contacts')).toBeInTheDocument()
    expect(names()).toEqual(['Ada Lovelace', 'Grace Hopper'])
    expect(screen.getByRole('link', { name: 'Ada Lovelace' })).toHaveAttribute('href', '/contacts/1')
    expect(screen.getByRole('link', { name: 'Acme' })).toHaveAttribute('href', '/organizations/10')
    const row = screen.getByRole('row', { name: /Ada Lovelace/ })
    expect(within(row).getByText('CTO')).toBeInTheDocument()
    expect(within(row).getByText('Customer')).toBeInTheDocument()
  })

  test('search matches organization, email and phone', async () => {
    mockApi({ 'GET /api/contacts': all })
    renderAt(<Contacts />, { path: '/contacts' })
    const user = userEvent.setup()

    const search = await screen.findByRole('searchbox', { name: 'Search contacts' })
    await user.type(search, 'acme')
    expect(names()).toEqual(['Ada Lovelace'])
    await user.clear(search)
    await user.type(search, '555')
    expect(names()).toEqual(['Grace Hopper'])
    await user.clear(search)
    await user.type(search, 'lead')
    expect(names()).toEqual(['Grace Hopper'])
  })

  test('the status filter shows counts and filters by status in the URL', async () => {
    mockApi({ 'GET /api/contacts': all, 'GET /api/contacts?status=customer': customers })
    const router = renderAt(<Contacts />, { path: '/contacts' })
    const user = userEvent.setup()

    const filter = await screen.findByRole('radiogroup', { name: 'Filter by status' })
    expect(await within(filter).findByRole('radio', { name: 'All 2' })).toBeChecked()
    expect(within(filter).getByRole('radio', { name: 'Qualified 0' })).not.toBeChecked()

    await user.click(within(filter).getByRole('radio', { name: 'Customer 1' }))
    expect(router.state.location.search).toBe('?status=customer')
    await vi.waitFor(() => expect(names()).toEqual(['Ada Lovelace']))
    expect(within(filter).getByRole('radio', { name: 'Customer 1' })).toBeChecked()

    await user.click(within(filter).getByRole('radio', { name: 'All 2' }))
    expect(router.state.location.search).toBe('')
    await vi.waitFor(() => expect(names()).toEqual(['Ada Lovelace', 'Grace Hopper']))
  })

  test('an unknown status in the URL shows every contact', async () => {
    mockApi({ 'GET /api/contacts': all })
    renderAt(<Contacts />, { path: '/contacts?status=nonsense', route: '/contacts' })

    expect(await screen.findByRole('radio', { name: 'All 2' })).toBeChecked()
    expect(names()).toEqual(['Ada Lovelace', 'Grace Hopper'])
  })

  test('shows the empty state with no contacts', async () => {
    mockApi({ 'GET /api/contacts': { items: [], counts: { all: 0, lead: 0, qualified: 0, customer: 0 } } })
    renderAt(<Contacts />, { path: '/contacts' })

    expect(await screen.findByText('No contacts yet')).toBeInTheDocument()
    expect(screen.getByText('0 contacts')).toBeInTheDocument()
  })

  test('clicking a row opens the contact', async () => {
    mockApi({ 'GET /api/contacts': all })
    const router = renderAt(<Contacts />, { path: '/contacts' })
    const user = userEvent.setup()

    await user.click(within(await screen.findByRole('row', { name: /Grace Hopper/ })).getByText('555-0100'))
    expect(router.state.location.pathname).toBe('/contacts/2')
  })

  test('New contact saves through the API', async () => {
    const created = vi.fn((body: unknown) => ({ ...detail(contact({ id: 3 })), ...(body as object) }))
    mockApi({ 'GET /api/contacts': all, 'GET /api/organizations': [], 'POST /api/contacts': created })
    renderAt(<Contacts />, { path: '/contacts' })
    const user = userEvent.setup()

    await user.click(await screen.findByRole('button', { name: 'New contact' }))
    const dialog = await screen.findByRole('dialog', { name: 'New contact' })
    await user.type(within(dialog).getByLabelText(/Name/), 'Alan Turing')
    await user.click(within(dialog).getByRole('button', { name: 'Save' }))

    await vi.waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(created).toHaveBeenCalledWith(expect.objectContaining({ name: 'Alan Turing', organization_id: null }))
  })

  test('Edit shows the contact and saves changes', async () => {
    const saved = vi.fn((body: unknown) => ({ ...detail(grace), ...(body as object) }))
    mockApi({ 'GET /api/contacts': all, 'GET /api/organizations': [], 'PUT /api/contacts/2': saved })
    renderAt(<Contacts />, { path: '/contacts' })

    const user = await openActions('Grace Hopper', 'Edit')
    const dialog = await screen.findByRole('dialog', { name: 'Edit contact' })
    const name = within(dialog).getByLabelText(/Name/)
    expect(name).toHaveValue('Grace Hopper')
    await user.type(name, ' Jr')
    await user.click(within(dialog).getByRole('button', { name: 'Save' }))

    await vi.waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(saved).toHaveBeenCalledWith(expect.objectContaining({ name: 'Grace Hopper Jr', phone: '555-0100' }))
  })

  test('Delete says what happens to linked records, then deletes', async () => {
    const removed = vi.fn(() => undefined)
    mockApi({
      'GET /api/contacts': all,
      'GET /api/contacts/1': detail(ada, 4, 1),
      'DELETE /api/contacts/1': removed,
    })
    renderAt(<Contacts />, { path: '/contacts' })

    const user = await openActions('Ada Lovelace', 'Delete')
    const dialog = await screen.findByRole('alertdialog', { name: 'Delete contact' })
    expect(dialog).toHaveTextContent(
      'Delete Ada Lovelace? Their 4 activities will be deleted. Their 1 deal will be kept, with no main contact.',
    )
    await user.click(within(dialog).getByRole('button', { name: 'Delete' }))

    await vi.waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    expect(removed).toHaveBeenCalled()
  })
})
