import { afterEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Route, Routes } from 'react-router'
import { deal, meta } from '../test/fixtures'
import { mockApi, renderWithApp } from '../test/render'
import { Deals } from './Deals'

afterEach(() => vi.unstubAllGlobals())

const deals = [
  deal({
    id: 1,
    name: 'Warehouse scanners',
    organization_id: 5,
    organization_name: 'Northwind',
    contact_id: 7,
    contact_name: 'Priya Shah',
    stage: 'proposal',
    value: 48500,
    probability: 50,
    expected_value: 24250,
    close_date: '2026-01-10',
    is_late: true,
  }),
  deal({ id: 2, name: 'Cloud migration', stage: 'new', value: 2000, probability: 10, expected_value: 200 }),
  deal({ id: 3, name: 'Kitchen equipment', stage: 'won', value: 9000, probability: 100, expected_value: 9000 }),
]

function setup(routes: Record<string, unknown> = {}) {
  const fetch = mockApi({
    'GET /deals': deals,
    'GET /meta': meta,
    'GET /organizations': [],
    'GET /contacts': [],
    ...routes,
  })
  renderWithApp(
    <Routes>
      <Route path="/deals" element={<Deals />} />
      <Route path="/deals/:id" element={<p>Deal page</p>} />
    </Routes>,
    '/deals',
  )
  return fetch
}

const rowOf = (name: string) => screen.getByText(name).closest('tr') as HTMLElement

describe('Deals', () => {
  it('lists deals with stage, value, probability and expected revenue', async () => {
    setup()
    await screen.findByText('Warehouse scanners')
    const row = rowOf('Warehouse scanners')
    expect(within(row).getByRole('link', { name: 'Northwind' })).toHaveAttribute('href', '/organizations/5')
    expect(within(row).getByRole('link', { name: 'Priya Shah' })).toHaveAttribute('href', '/contacts/7')
    expect(within(row).getByText('Proposal')).toBeInTheDocument()
    expect(within(row).getByText('$48,500 USD')).toBeInTheDocument()
    expect(within(row).getByText('50%')).toBeInTheDocument()
    expect(within(row).getByText('$24,250 USD')).toBeInTheDocument()
    expect(within(rowOf('Cloud migration')).getAllByText('—')).toHaveLength(2)
  })

  it('marks late deals with text, not only colour (R17)', async () => {
    setup()
    await screen.findByText('Warehouse scanners')
    expect(within(rowOf('Warehouse scanners')).getByText('Late')).toBeInTheDocument()
    expect(within(rowOf('Cloud migration')).queryByText('Late')).toBeNull()
  })

  it('sorts stages in pipeline order, not alphabetically (R11)', async () => {
    setup()
    await screen.findByText('Warehouse scanners')
    const names = () =>
      screen
        .getAllByRole('row')
        .slice(1)
        .map((r) => within(r).getAllByRole('cell')[0].textContent)
    // Like the other number columns, the first click puts the furthest stage first.
    await userEvent.click(screen.getByRole('button', { name: /Stage/ }))
    expect(names()).toEqual(['Kitchen equipment', 'Warehouse scanners', 'Cloud migration'])
    await userEvent.click(screen.getByRole('button', { name: /Stage/ }))
    expect(names()).toEqual(['Cloud migration', 'Warehouse scanners', 'Kitchen equipment'])
  })

  it('finds deals by stage name (R10)', async () => {
    setup()
    await screen.findByText('Warehouse scanners')
    await userEvent.type(screen.getByRole('searchbox', { name: 'Search deals' }), 'won')
    expect(screen.getByText('1 deal of 3')).toBeInTheDocument()
  })

  it('opens a deal, and the dialogs for adding and editing one', async () => {
    setup()
    await userEvent.click(await screen.findByRole('button', { name: 'Edit Cloud migration' }))
    expect(screen.getByRole('dialog', { name: 'Edit deal' })).toBeInTheDocument()
    expect(screen.getByLabelText(/Name/)).toHaveValue('Cloud migration')
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    await userEvent.click(screen.getByRole('button', { name: 'Add deal' }))
    expect(screen.getByRole('dialog', { name: 'Add deal' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    await userEvent.click(screen.getByText('Kitchen equipment'))
    expect(await screen.findByText('Deal page')).toBeInTheDocument()
  })

  it('deletes a deal and its activities once confirmed (R42)', async () => {
    const fetch = setup({
      'GET /deals/2/delete-impact': { activities: 2 },
      'DELETE /deals/2': new Response(null, { status: 204 }),
    })
    await userEvent.click(await screen.findByRole('button', { name: 'Delete Cloud migration' }))
    expect(await screen.findByRole('dialog')).toHaveTextContent(
      'Its 2 activities, including stage changes, will be deleted.',
    )
    await userEvent.click(screen.getByRole('button', { name: 'Delete' }))
    await waitFor(() =>
      expect(fetch).toHaveBeenCalledWith('/api/deals/2', expect.objectContaining({ method: 'DELETE' })),
    )
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  })

  it('offers to add the first deal when there are none', async () => {
    setup({ 'GET /deals': [] })
    await userEvent.click(await screen.findByRole('button', { name: 'Add the first one.' }))
    expect(screen.getByRole('dialog', { name: 'Add deal' })).toBeInTheDocument()
  })

  it('says so when the list cannot be loaded', async () => {
    setup({ 'GET /deals': new Response('{}', { status: 500 }) })
    expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong.')
  })
})
