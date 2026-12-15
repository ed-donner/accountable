import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, test, vi, type MockInstance } from 'vitest'
import type { Organization } from '../api/types'
import { mockApi, renderAt } from '../test/render'
import Organizations from './Organizations'

const organization = (fields: Partial<Organization>): Organization => ({
  id: 1,
  name: 'Org',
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
  ...fields,
})

const organizations = [
  organization({
    id: 1,
    name: 'Globex',
    website: 'globex.com',
    industry: 'Energy',
    contact_count: 3,
    deal_count: 2,
    open_deal_count: 2,
    open_value: 120000,
  }),
  organization({ id: 2, name: 'Acme', industry: 'Retail', contact_count: 1 }),
]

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

describe('Organizations', () => {
  test('lists organizations by name with their website, counts and open value', async () => {
    mockApi({ 'GET /api/organizations': organizations })
    renderAt(<Organizations />, { path: '/organizations' })

    expect(await screen.findByText('2 organizations')).toBeInTheDocument()
    expect(names()).toEqual(['Acme', 'Globex'])
    expect(screen.getByRole('link', { name: 'Globex' })).toHaveAttribute('href', '/organizations/1')
    expect(screen.getByRole('link', { name: 'globex.com' })).toHaveAttribute('href', 'https://globex.com')
    const globex = screen.getByRole('row', { name: /Globex/ })
    expect(within(globex).getByText('$120,000')).toBeInTheDocument()
    expect(within(globex).getByText('Energy')).toBeInTheDocument()
  })

  test('search matches name and industry; numbers sort', async () => {
    mockApi({ 'GET /api/organizations': organizations })
    renderAt(<Organizations />, { path: '/organizations' })
    const user = userEvent.setup()

    const search = await screen.findByRole('searchbox', { name: 'Search organizations' })
    await user.type(search, 'energy')
    expect(names()).toEqual(['Globex'])
    await user.clear(search)
    await user.type(search, 'globex.com')
    expect(names()).toEqual(['Globex'])
    await user.clear(search)

    await user.click(within(screen.getByRole('columnheader', { name: /^Contacts/ })).getByRole('button'))
    expect(names()).toEqual(['Acme', 'Globex'])
    await user.click(within(screen.getByRole('columnheader', { name: /Open deals/ })).getByRole('button'))
    await user.click(within(screen.getByRole('columnheader', { name: /Open deals/ })).getByRole('button'))
    expect(names()).toEqual(['Globex', 'Acme'])
  })

  test('shows the empty state with no organizations', async () => {
    mockApi({ 'GET /api/organizations': [] })
    renderAt(<Organizations />, { path: '/organizations' })

    expect(await screen.findByText('No organizations yet')).toBeInTheDocument()
  })

  test('clicking a row opens the organization', async () => {
    mockApi({ 'GET /api/organizations': organizations })
    const router = renderAt(<Organizations />, { path: '/organizations' })
    const user = userEvent.setup()

    await user.click(within(await screen.findByRole('row', { name: /Acme/ })).getByText('Retail'))
    expect(router.state.location.pathname).toBe('/organizations/2')
  })

  test('New organization saves through the API', async () => {
    const created = vi.fn((body: unknown) => ({ ...organization({ id: 3 }), ...(body as object) }))
    mockApi({ 'GET /api/organizations': organizations, 'POST /api/organizations': created })
    renderAt(<Organizations />, { path: '/organizations' })
    const user = userEvent.setup()

    await user.click(await screen.findByRole('button', { name: 'New organization' }))
    const dialog = await screen.findByRole('dialog', { name: 'New organization' })
    await user.type(within(dialog).getByLabelText(/Name/), 'Initech')
    await user.type(within(dialog).getByLabelText('Industry'), 'Software')
    await user.click(within(dialog).getByRole('button', { name: 'Save' }))

    await vi.waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(created).toHaveBeenCalledWith({ name: 'Initech', website: '', industry: 'Software', notes: '' })
  })

  test('Edit shows the organization and saves changes', async () => {
    const saved = vi.fn((body: unknown) => ({ ...organizations[1], ...(body as object) }))
    mockApi({ 'GET /api/organizations': organizations, 'PUT /api/organizations/2': saved })
    renderAt(<Organizations />, { path: '/organizations' })

    const user = await openActions('Acme', 'Edit')
    const dialog = await screen.findByRole('dialog', { name: 'Edit organization' })
    expect(within(dialog).getByLabelText(/Name/)).toHaveValue('Acme')
    await user.type(within(dialog).getByLabelText('Website'), 'acme.com')
    await user.click(within(dialog).getByRole('button', { name: 'Save' }))

    await vi.waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(saved).toHaveBeenCalledWith(expect.objectContaining({ name: 'Acme', website: 'acme.com' }))
  })

  test('Delete deletes an organization without deals', async () => {
    const removed = vi.fn(() => undefined)
    mockApi({ 'GET /api/organizations': organizations, 'DELETE /api/organizations/2': removed })
    renderAt(<Organizations />, { path: '/organizations' })

    const user = await openActions('Acme', 'Delete')
    const dialog = await screen.findByRole('alertdialog', { name: 'Delete organization' })
    expect(dialog).toHaveTextContent('Delete Acme? Its 1 contact will be kept, with no organization.')
    await user.click(within(dialog).getByRole('button', { name: 'Delete' }))

    await vi.waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    expect(removed).toHaveBeenCalled()
  })

  test('Delete is refused for an organization with deals', async () => {
    mockApi({ 'GET /api/organizations': organizations })
    renderAt(<Organizations />, { path: '/organizations' })

    const user = await openActions('Globex', 'Delete')
    const dialog = await screen.findByRole('alertdialog', { name: 'Can’t delete organization' })
    expect(dialog).toHaveTextContent('Globex has 2 deals. Move or delete them before deleting Globex.')
    expect(within(dialog).queryByRole('button', { name: 'Delete' })).not.toBeInTheDocument()
    await user.click(within(dialog).getByRole('button', { name: 'Close' }))
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  })
})
