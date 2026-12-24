// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { App } from '../App'
import { dollarInput, money } from '../features/deals/api'

const companies = [
  { id: 1, name: 'Cedar Works', industry: 'Manufacturing', website: null, notes: null },
  { id: 2, name: 'Atlas Health', industry: 'Healthcare', website: null, notes: null },
]
const contacts = [
  { id: 1, name: 'Maya', status: 'Customer', organization_id: 1, organization_name: 'Cedar Works' },
  { id: 2, name: 'Amira', status: 'Lead', organization_id: 2, organization_name: 'Atlas Health' },
  { id: 3, name: 'Theo', status: 'Qualified', organization_id: 1, organization_name: 'Cedar Works' },
]
const deal = {
  id: 12, name: 'Example deal', organization_id: 1, organization_name: 'Cedar Works',
  main_contact_id: 1, main_contact_name: 'Maya', value_cents: 100_00, probability_bps: 5000,
  stage: 'Proposal', expected_close_date: '2025-03-01', actual_close_date: null, position: 0,
}

beforeEach(() => {
  if (!HTMLDialogElement.prototype.showModal) {
    HTMLDialogElement.prototype.showModal = function () { this.setAttribute('open', '') }
    HTMLDialogElement.prototype.close = function () { this.removeAttribute('open') }
  }
  vi.stubGlobal('fetch', vi.fn(async (input: string, init: RequestInit) => {
    if (init.method === 'POST') return Response.json({
      detail: { message: 'Check the form.', fields: { value: 'Enter a nonnegative USD value.' } },
    }, { status: 422 })
    const url = new URL(input, 'http://local')
    if (url.pathname.endsWith('/next-follow-up')) return Response.json(null)
    if (url.pathname === '/api/organizations/1') return Response.json(companies[0])
    if (url.pathname === '/api/organizations') return Response.json(companies)
    if (url.pathname === '/api/contacts') return Response.json(contacts.filter((contact) =>
      !url.searchParams.has('organization_id') || String(contact.organization_id) === url.searchParams.get('organization_id'),
    ))
    if (url.pathname === '/api/deals/12') return Response.json(deal)
    if (url.pathname === '/api/deals') return Response.json([deal])
    return Response.json([])
  }))
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

function open(path: string) {
  render(<MemoryRouter initialEntries={[path]}><App /></MemoryRouter>)
  return userEvent.setup()
}

describe('customer record tables', () => {
  it('searches visible related names within the linked list and shows an empty state', async () => {
    const user = open('/organizations/1')
    const search = await screen.findByRole('searchbox', { name: 'Search contacts' })
    await user.type(search, 'cEdAR woRKS')
    expect(within(screen.getByRole('table', { name: 'contacts' })).getAllByRole('row')).toHaveLength(3)
    await user.clear(search)
    await user.type(search, 'atlas')
    expect(screen.queryByRole('table', { name: 'contacts' })).toBeNull()
    expect(screen.getByText(/No matches/)).toBeTruthy()
  })

  it('sorts in both directions and filters all contact statuses', async () => {
    const user = open('/contacts')
    const table = await screen.findByRole('table', { name: 'contacts' })
    const names = () => within(table).getAllByRole('link').map((link) => link.textContent)
    const sort = within(table).getByRole('button', { name: 'Name' })
    await user.click(sort)
    expect(names()).toEqual(['Amira', 'Maya', 'Theo'])
    await user.click(sort)
    expect(names()).toEqual(['Theo', 'Maya', 'Amira'])
    const status = screen.getByRole('combobox', { name: 'Contact status' })
    for (const [choice, name] of [['Lead', 'Amira'], ['Qualified', 'Theo'], ['Customer', 'Maya']]) {
      await user.selectOptions(status, choice)
      expect(names()).toEqual([name])
    }
    await user.selectOptions(status, '')
    expect(names()).toHaveLength(3)
  })
})

it('preselects the parent, filters eligible main contacts, and preserves entries on save failure', async () => {
  const user = open('/organizations/1')
  await user.click(await screen.findByRole('button', { name: 'Add deal' }))
  const dialog = await screen.findByRole('dialog', { name: 'Add deal' })
  const form = within(dialog)
  const organization = await form.findByLabelText('Organization') as HTMLSelectElement
  const main = form.getByLabelText('Main contact') as HTMLSelectElement
  expect(organization.value).toBe('1')
  expect([...main.options].map(({ text }) => text)).toEqual(['No main contact', 'Maya', 'Theo'])
  await user.selectOptions(main, '1')
  await user.selectOptions(organization, '2')
  expect(main.value).toBe('')
  expect([...main.options].map(({ text }) => text)).toEqual(['No main contact', 'Amira'])
  await user.type(form.getByLabelText('Name'), 'Keep this')
  await user.type(form.getByLabelText('Value (USD)'), '-8')
  await user.click(form.getByRole('button', { name: 'Save' }))
  expect(await form.findByText('Enter a nonnegative USD value.')).toBeTruthy()
  expect(form.getByDisplayValue('Keep this')).toBeTruthy()
  expect(form.getByDisplayValue('-8')).toBeTruthy()
  expect(organization.value).toBe('2')
})

it('labels expected and actual close dates in forms and shows the destination probability', async () => {
  const user = open('/deals/12')
  await user.click(await screen.findByRole('button', { name: 'Edit Example deal' }))
  const form = within(await screen.findByRole('dialog'))
  expect(await form.findByLabelText('Expected close date')).toBeTruthy()
  await user.selectOptions(form.getByLabelText('Stage'), 'Won')
  expect(form.getByLabelText('Actual close date')).toBeTruthy()
  expect((form.getByLabelText('Probability (%)') as HTMLInputElement).value).toBe('100')
})

it('keeps both cents at the maximum supported deal value', () => {
  expect(dollarInput(Number.MAX_SAFE_INTEGER)).toBe('90071992547409.91')
  expect(money(Number.MAX_SAFE_INTEGER)).toBe('$90,071,992,547,409.91 USD')
})
