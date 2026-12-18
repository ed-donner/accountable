import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, test, vi, type MockInstance } from 'vitest'
import { mockApi, renderAt } from '../test/render'
import { SearchBox } from './SearchBox'
import type { SearchResults } from './types'

const all: SearchResults = {
  organizations: [{ id: 1, name: 'Acme', secondary: 'Manufacturing' }],
  contacts: [
    { id: 2, name: 'Acme Person', secondary: 'Acme' },
    { id: 3, name: 'Acme Loner', secondary: '' },
  ],
  deals: [{ id: 4, name: 'Acme renewal', secondary: 'Acme', stage: 'proposal' }],
}
const none: SearchResults = { organizations: [], contacts: [], deals: [] }

let errors: MockInstance
beforeEach(() => {
  errors = vi.spyOn(console, 'error')
})
afterEach(() => {
  expect(errors).not.toHaveBeenCalled()
  vi.restoreAllMocks()
})

function show(replies: Record<string, unknown>) {
  mockApi(replies)
  const router = renderAt(<SearchBox />, { path: '/' })
  return { router, user: userEvent.setup(), box: screen.getByRole('combobox', { name: 'Search' }) }
}

describe('SearchBox', () => {
  test('has the placeholder, and no panel with nothing typed', () => {
    const { box } = show({})
    expect(box).toHaveAttribute('placeholder', 'Search organizations, contacts and deals')
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  })

  test('tells screen readers the panel is open only while it shows', async () => {
    const { user, box } = show({ 'GET /api/search?q=acme': all })
    expect(box).toHaveAttribute('aria-expanded', 'false')
    await user.type(box, 'acme')
    await screen.findByRole('listbox')
    expect(box).toHaveAttribute('aria-expanded', 'true')
    await user.keyboard('{Escape}')
    expect(box).toHaveAttribute('aria-expanded', 'false')
  })

  test('groups results as Organizations, Contacts, Deals with secondary text and the deal’s stage chip', async () => {
    const { user, box } = show({ 'GET /api/search?q=acme': all })
    await user.type(box, 'acme')
    const list = await screen.findByRole('listbox')
    const headings = within(list)
      .getAllByText(/^(Organizations|Contacts|Deals)$/)
      .map((h) => h.textContent)
    expect(headings).toEqual(['Organizations', 'Contacts', 'Deals'])
    expect(within(list).getByText('Manufacturing')).toBeInTheDocument()
    const deal = within(list).getByRole('option', { name: /Acme renewal/ })
    expect(deal).toHaveTextContent('Proposal')
    expect(within(list).getAllByRole('option')).toHaveLength(4)
  })

  test('leaves out a group with no match', async () => {
    const { user, box } = show({ 'GET /api/search?q=ac': { ...none, deals: all.deals } })
    await user.type(box, 'ac')
    const list = await screen.findByRole('listbox')
    expect(within(list).getByText('Deals')).toBeInTheDocument()
    expect(within(list).queryByText('Organizations')).not.toBeInTheDocument()
    expect(within(list).queryByText('Contacts')).not.toBeInTheDocument()
  })

  test('arrow keys cross the groups, and Enter opens the page and closes the panel', async () => {
    const { user, box, router } = show({ 'GET /api/search?q=acme': all })
    await user.type(box, 'acme')
    await screen.findByRole('listbox')
    await user.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}')
    expect(screen.getByRole('option', { selected: true })).toHaveTextContent('Acme renewal')
    await user.keyboard('{Enter}')
    expect(router.state.location.pathname).toBe('/deals/4')
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  })

  test('clicking a result opens its page', async () => {
    const { user, box, router } = show({ 'GET /api/search?q=acme': all })
    await user.type(box, 'acme')
    await user.click(await screen.findByRole('option', { name: /Acme Loner/ }))
    expect(router.state.location.pathname).toBe('/contacts/3')
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  })

  test('Escape closes the panel and keeps the text', async () => {
    const { user, box } = show({ 'GET /api/search?q=acme': all })
    await user.type(box, 'acme')
    await screen.findByRole('listbox')
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
    expect(box).toHaveValue('acme')
  })

  test('says No matches when nothing matches', async () => {
    const { user, box } = show({ 'GET /api/search?q=zzzz': none })
    await user.type(box, 'zzzz')
    expect(await screen.findByText('No matches')).toBeInTheDocument()
  })

  test('clearing the box closes the panel', async () => {
    const { user, box } = show({ 'GET /api/search?q=acme': all })
    await user.type(box, 'acme')
    await screen.findByRole('listbox')
    await user.clear(box)
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  })
})
