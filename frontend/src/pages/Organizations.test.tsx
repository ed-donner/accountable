import { afterEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Route, Routes } from 'react-router'
import type { Organization } from '../api/types'
import { org } from '../test/fixtures'
import { mockApi, renderWithApp } from '../test/render'
import { Organizations } from './Organizations'

afterEach(() => vi.unstubAllGlobals())

const northwind: Organization = {
  ...org(1, 'Northwind Traders'),
  website: 'https://www.northwind.com',
  industry: 'Retail',
  contact_count: 4,
  deal_count: 3,
  open_value: 48500,
}
const globex: Organization = { ...org(2, 'Globex'), contact_count: 0, deal_count: 0, open_value: 0 }

const body = (init: RequestInit | undefined) => JSON.parse(String(init?.body))

function setup(routes: Record<string, unknown> = {}) {
  const fetch = mockApi({ 'GET /organizations': [northwind, globex], ...routes })
  renderWithApp(
    <Routes>
      <Route path="/organizations" element={<Organizations />} />
      <Route path="/organizations/:id" element={<p>Organization page</p>} />
    </Routes>,
    '/organizations',
  )
  return fetch
}

describe('Organizations', () => {
  it('lists organizations with their industry, website, counts and open value (R20)', async () => {
    setup()
    expect(await screen.findByText('Northwind Traders')).toBeInTheDocument()
    expect(screen.getByText('2 organizations')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'northwind.com' })).toHaveAttribute('href', 'https://www.northwind.com')
    expect(screen.getByText('$48,500 USD')).toBeInTheDocument()
    expect(screen.getByText('Retail')).toBeInTheDocument()
  })

  it('opens an organization when its row is clicked (R13)', async () => {
    setup()
    await userEvent.click(await screen.findByText('Globex'))
    expect(await screen.findByText('Organization page')).toBeInTheDocument()
  })

  it('adds an organization from the dialog (R12)', async () => {
    const fetch = setup({ 'POST /organizations': (init: RequestInit | undefined) => ({ id: 3, ...body(init) }) })
    await screen.findByText('Northwind Traders')
    await userEvent.click(screen.getByRole('button', { name: 'Add organization' }))
    await userEvent.type(screen.getByLabelText(/Name/), 'Initech')
    await userEvent.type(screen.getByLabelText('Website'), 'initech.com')
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    const post = fetch.mock.calls.find(([, init]) => init?.method === 'POST')
    expect(body(post?.[1])).toMatchObject({ name: 'Initech', website: 'initech.com' })
  })

  it("shows the backend's field errors next to the field (R24)", async () => {
    setup({
      'POST /organizations': () =>
        new Response(JSON.stringify({ detail: [{ loc: ['body', 'name'], msg: 'Value error, Name is taken' }] }), {
          status: 422,
        }),
    })
    await screen.findByText('Northwind Traders')
    await userEvent.click(screen.getByRole('button', { name: 'Add organization' }))
    await userEvent.type(screen.getByLabelText(/Name/), 'Globex')
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Name is taken')
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })

  it('edits an organization with the form filled in (R13)', async () => {
    const fetch = setup({ 'PUT /organizations/1': (init: RequestInit | undefined) => ({ id: 1, ...body(init) }) })
    await userEvent.click(await screen.findByRole('button', { name: 'Edit Northwind Traders' }))
    const name = screen.getByLabelText(/Name/)
    expect(name).toHaveValue('Northwind Traders')
    await userEvent.clear(name)
    await userEvent.type(name, 'Northwind Ltd')
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))
    await waitFor(() => expect(fetch).toHaveBeenCalledWith('/api/organizations/1', expect.anything()))
  })

  it('says what a delete keeps before deleting (R14, R43)', async () => {
    const fetch = setup({
      'GET /organizations/1/delete-impact': { contacts: 4, deals: 3 },
      'DELETE /organizations/1': new Response(null, { status: 204 }),
    })
    await userEvent.click(await screen.findByRole('button', { name: 'Delete Northwind Traders' }))
    const dialog = await screen.findByRole('dialog', { name: 'Delete Northwind Traders?' })
    expect(dialog).toHaveTextContent('Its 4 contacts and 3 deals will be kept, with no organization.')
    expect(fetch).not.toHaveBeenCalledWith('/api/organizations/1', expect.objectContaining({ method: 'DELETE' }))
    await userEvent.click(screen.getByRole('button', { name: 'Delete' }))
    await waitFor(() =>
      expect(fetch).toHaveBeenCalledWith('/api/organizations/1', expect.objectContaining({ method: 'DELETE' })),
    )
  })

  it('still asks before deleting when the impact cannot be loaded', async () => {
    setup({ 'GET /organizations/2/delete-impact': new Response('{}', { status: 500 }) })
    await userEvent.click(await screen.findByRole('button', { name: 'Delete Globex' }))
    expect(await screen.findByRole('dialog')).toHaveTextContent('This cannot be undone.')
  })

  it('offers to add the first organization when there are none', async () => {
    mockApi({ 'GET /organizations': [] })
    renderWithApp(<Organizations />)
    await userEvent.click(await screen.findByRole('button', { name: 'Add the first one.' }))
    expect(screen.getByRole('dialog', { name: 'Add organization' })).toBeInTheDocument()
  })

  it('says so when the list cannot be loaded', async () => {
    mockApi({ 'GET /organizations': new Response('{}', { status: 500 }) })
    renderWithApp(<Organizations />)
    expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong.')
  })
})
