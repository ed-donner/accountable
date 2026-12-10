import { afterEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { Contact } from '../api/types'
import { contact, org } from '../test/fixtures'
import { mockApi, renderWithApp } from '../test/render'
import { Contacts } from './Contacts'

afterEach(() => vi.unstubAllGlobals())

const people: Contact[] = [
  { ...contact(1, 'Priya Shah', 1, 'Northwind'), email: 'priya@northwind.com', status: 'customer' },
  { ...contact(2, 'Tom Lee', null), job_title: 'Buyer', phone: '+1 555 0100' },
  { ...contact(3, 'Ana Ruiz', 1, 'Northwind'), status: 'qualified' },
  contact(4, 'Max Kim', null),
]

function setup(url = '/contacts', routes: Record<string, unknown> = {}) {
  const fetch = mockApi({ 'GET /contacts': people, 'GET /organizations': [org(1, 'Northwind')], ...routes })
  renderWithApp(<Contacts />, url)
  return fetch
}

const filter = () => screen.getByRole('group', { name: 'Filter by status' })

describe('Contacts', () => {
  it('lists contacts with their organization, email and status', async () => {
    setup()
    expect(await screen.findByText('Priya Shah')).toBeInTheDocument()
    expect(screen.getByText('4 contacts')).toBeInTheDocument()
    expect(screen.getAllByRole('link', { name: 'Northwind' })[0]).toHaveAttribute('href', '/organizations/1')
    expect(screen.getByText('Buyer')).toBeInTheDocument()
    expect(screen.getByText(/@northwind\.com/)).toBeInTheDocument()
  })

  it('filters by status with a count for each (R16)', async () => {
    setup()
    await screen.findByText('Priya Shah')
    expect(within(filter()).getByRole('button', { name: /All/ })).toHaveTextContent('4')
    expect(within(filter()).getByRole('button', { name: /Lead/ })).toHaveTextContent('2')
    await userEvent.click(within(filter()).getByRole('button', { name: /Customer/ }))
    expect(screen.getByText('1 customer')).toBeInTheDocument()
    expect(screen.queryByText('Tom Lee')).toBeNull()
    expect(within(filter()).getByRole('button', { name: /Customer/ })).toHaveAttribute('aria-pressed', 'true')
    await userEvent.click(within(filter()).getByRole('button', { name: /All/ }))
    expect(screen.getByText('Tom Lee')).toBeInTheDocument()
  })

  it('says when no contact has the chosen status, and adds one with it', async () => {
    const fetch = setup('/contacts?status=customer', { 'GET /contacts': [contact(2, 'Tom Lee', null)] })
    expect(await screen.findByText('No contacts with the Customer status.')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Add a contact.' }))
    expect(screen.getByLabelText(/Status/)).toHaveValue('customer')
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(fetch).not.toHaveBeenCalledWith('/api/contacts', expect.objectContaining({ method: 'POST' }))
  })

  it('adds a contact, checking the email first (R12, R24)', async () => {
    const fetch = setup('/contacts', {
      'POST /contacts': (init: RequestInit | undefined) => ({ id: 9, ...JSON.parse(String(init?.body)) }),
    })
    await screen.findByText('Priya Shah')
    await userEvent.click(screen.getByRole('button', { name: 'Add contact' }))
    await userEvent.type(screen.getByLabelText(/Name/), 'New Person')
    await userEvent.type(screen.getByLabelText('Email'), 'not-an-email')
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Enter an email like name@example.com')
    await userEvent.clear(screen.getByLabelText('Email'))
    await userEvent.type(screen.getByLabelText('Email'), 'new@example.com')
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    const post = fetch.mock.calls.find(([, init]) => init?.method === 'POST')
    expect(JSON.parse(String(post?.[1]?.body))).toMatchObject({
      name: 'New Person',
      email: 'new@example.com',
      status: 'lead',
      organization_id: null,
    })
  })

  it('edits a contact with the form filled in', async () => {
    setup()
    await userEvent.click(await screen.findByRole('button', { name: 'Edit Tom Lee' }))
    expect(screen.getByLabelText(/Name/)).toHaveValue('Tom Lee')
    expect(screen.getByLabelText('Job title')).toHaveValue('Buyer')
    expect(screen.getByLabelText('Phone')).toHaveValue('+1 555 0100')
  })

  it('says what deleting a contact does (R41, R43)', async () => {
    setup('/contacts', {
      'GET /contacts/1/delete-impact': { activities_deleted: 3, activities_kept: 2, deals_unlinked: 1 },
    })
    await userEvent.click(await screen.findByRole('button', { name: 'Delete Priya Shah' }))
    const dialog = await screen.findByRole('dialog', { name: 'Delete Priya Shah?' })
    expect(dialog).toHaveTextContent('Their 3 activities will be deleted.')
    expect(dialog).toHaveTextContent('2 activities logged on deals will stay on those deals.')
    expect(dialog).toHaveTextContent("The deal where they're the main contact will be kept, with no main contact.")
  })

  it('says so when the list cannot be loaded', async () => {
    setup('/contacts', { 'GET /contacts': new Response('{}', { status: 500 }) })
    expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong.')
  })
})
