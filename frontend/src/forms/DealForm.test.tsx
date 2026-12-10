import { afterEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { contactChoices, DealFormDialog } from './DealForm'
import { mockApi, renderWithApp } from '../test/render'
import { contact, meta, org } from '../test/fixtures'

const orgs = [org(1, 'Northwind'), org(2, 'Globex')]
const contacts = [
  contact(10, 'Ann North', 1, 'Northwind'),
  contact(11, 'Bob North', 1, 'Northwind'),
  contact(20, 'Gina Globex', 2, 'Globex'),
  contact(30, 'Solo Person', null),
]

afterEach(() => vi.unstubAllGlobals())

function setup(props: Partial<Parameters<typeof DealFormDialog>[0]> = {}) {
  const fetch = mockApi({
    'GET /organizations': orgs,
    'GET /contacts': contacts,
    'GET /meta': meta,
    'POST /deals': (init: RequestInit | undefined) => ({ id: 1, ...JSON.parse(String(init?.body)) }),
  })
  renderWithApp(<DealFormDialog open onOpenChange={() => {}} {...props} />)
  return fetch
}

async function choose(trigger: string, option: RegExp) {
  await userEvent.click(screen.getByRole('combobox', { name: trigger }))
  await userEvent.click(await screen.findByRole('option', { name: option }))
}

describe('contactChoices (R25)', () => {
  it('narrows to the organization unless showing all', () => {
    expect(contactChoices(contacts, 1, false).map((o) => o.value)).toEqual([10, 11])
    expect(contactChoices(contacts, 1, true)).toHaveLength(4)
    expect(contactChoices(contacts, null, false)).toHaveLength(4)
  })
})

describe('DealFormDialog', () => {
  it('narrows the main contacts once an organization is chosen, with "show all" (R25)', async () => {
    setup()
    await choose('Organization', /Globex/)
    await userEvent.click(screen.getByRole('combobox', { name: 'Main contact' }))
    const listbox = await screen.findByRole('listbox')
    expect(within(listbox).queryByRole('option', { name: /Ann North/ })).toBeNull()
    expect(within(listbox).getByRole('option', { name: /Gina Globex/ })).toBeInTheDocument()
    await userEvent.keyboard('{Escape}')
    await userEvent.click(screen.getByRole('button', { name: 'Show all contacts' }))
    await userEvent.click(screen.getByRole('combobox', { name: 'Main contact' }))
    expect(await screen.findByRole('option', { name: /Ann North/ })).toBeInTheDocument()
  })

  it('fills an empty organization from the chosen contact (R25)', async () => {
    setup()
    await waitFor(() => expect(screen.getByRole('combobox', { name: 'Main contact' })).toBeEnabled())
    await choose('Main contact', /Bob North/)
    expect(screen.getByRole('combobox', { name: 'Organization' })).toHaveTextContent('Northwind')
  })

  it('shows field errors and does not submit until fixed (R24)', async () => {
    const fetch = setup()
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(await screen.findByText('Enter a name')).toBeInTheDocument()
    expect(screen.getByText('Enter an amount in USD, like 48500 or 19.99')).toBeInTheDocument()
    expect(fetch.mock.calls.some(([, init]) => init?.method === 'POST')).toBe(false)
  })

  it('sends the deal with the column stage fixed (R74)', async () => {
    const fetch = setup({ fixedStage: 'proposal' })
    expect(screen.getByRole('heading', { name: 'Add deal in Proposal' })).toBeInTheDocument()
    await userEvent.type(screen.getByLabelText(/Name/), 'Scanners')
    await userEvent.type(screen.getByLabelText(/Value/), '48500')
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))
    await waitFor(() => expect(fetch.mock.calls.some(([, init]) => init?.method === 'POST')).toBe(true))
    const post = fetch.mock.calls.find(([, init]) => init?.method === 'POST')!
    expect(JSON.parse(String(post[1]!.body))).toMatchObject({
      name: 'Scanners',
      stage: 'proposal',
      value: 48500,
      probability: null,
    })
  })
})
