import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Toaster } from 'sonner'
import { afterEach, beforeEach, describe, expect, test, vi, type MockInstance } from 'vitest'
import type { Deal } from '../api/types'
import { STAGES } from '../lib/stages'
import { mockApi, renderAt } from '../test/render'
import Pipeline from './Pipeline'

const deal = (fields: Partial<Deal>): Deal => ({
  id: 1,
  name: 'Deal',
  organization_id: 10,
  organization_name: 'Acme',
  contact_id: null,
  contact_name: null,
  stage: 'new',
  value: 1000,
  probability: 10,
  expected_revenue: 100,
  close_date: '2026-12-20',
  position: 0,
  late: false,
  days_late: 0,
  created_at: '2026-11-01T09:00:00',
  added_by: 'Dana Lee',
  changed_by: 'Dana Lee',
  ...fields,
})

const deals = [
  deal({ id: 1, name: 'Website rebuild', value: 10000, expected_revenue: 1000 }),
  deal({ id: 2, name: 'Support plan', value: 2000, expected_revenue: 200, position: 1 }),
  deal({ id: 3, name: 'Data migration', stage: 'qualified', value: 4000, probability: 25, expected_revenue: 1000 }),
  deal({ id: 4, name: 'Old contract', stage: 'won', value: 9000, probability: 100, expected_revenue: 9000 }),
]

const noContacts = { items: [], counts: { all: 0, lead: 0, qualified: 0, customer: 0 } }

/** Where jsdom would put each element if it did layout: columns side by side, cards stacked in each. */
function rectOf(element: Element): DOMRect {
  const column = element.closest<HTMLElement>('[data-stage]')
  if (!column) {
    // The floating card being dragged starts where its card on the board is.
    const picked = document.querySelector('[aria-pressed="true"]')
    return picked && element.querySelector('.floating') ? rectOf(picked) : new DOMRect()
  }
  const left = STAGES.indexOf(column.dataset.stage as Deal['stage']) * 300
  if (!element.hasAttribute('data-deal')) return new DOMRect(left, 0, 280, 800)
  const index = [...column.querySelectorAll('[data-deal]')].indexOf(element)
  return new DOMRect(left + 10, 100 + index * 100, 260, 80)
}

const layOutBoard = () =>
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    return rectOf(this)
  })

const cardNames = (stage: string) =>
  within(screen.getByRole('list', { name: `${stage} column` }))
    .queryAllByRole('button')
    .map((card) => card.getAttribute('data-deal'))

/** Focuses the named card and picks it up with Space, as a keyboard user would. */
async function pickUp(name: string) {
  const user = userEvent.setup()
  const card = await screen.findByRole('button', { name })
  card.focus()
  await user.keyboard(' ')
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

describe('Pipeline', () => {
  test('shows open totals, a tile per stage and the cards in each column', async () => {
    mockApi({ 'GET /api/deals': deals })
    renderAt(<Pipeline />, { path: '/pipeline' })

    expect(await screen.findByRole('button', { name: 'Website rebuild, $10,000' })).toBeInTheDocument()
    expect(screen.getByTestId('open-value')).toHaveTextContent('$16,000')
    expect(screen.getByTestId('open-expected')).toHaveTextContent('$2,200')
    const tile = within(screen.getByTestId('tile-new'))
    expect(tile.getByTestId('count')).toHaveTextContent('2')
    expect(tile.getByTestId('value')).toHaveTextContent('$12,000')
    expect(tile.getByTestId('expected')).toHaveTextContent('Expected $1,200')
    expect(cardNames('New')).toEqual(['Website rebuild', 'Support plan'])
    expect(cardNames('Won')).toEqual(['Old contract'])
    expect(within(screen.getByRole('list', { name: 'Lost column' })).getByText('Drop a deal here')).toBeInTheDocument()
  })

  test('clicking a card opens the deal', async () => {
    mockApi({ 'GET /api/deals': deals })
    const router = renderAt(<Pipeline />, { path: '/pipeline' })
    const user = userEvent.setup()

    await user.click(await screen.findByRole('button', { name: 'Data migration, $4,000' }))
    expect(router.state.location.pathname).toBe('/deals/3')
  })

  test('a stage tile’s add button opens a new deal in that stage', async () => {
    mockApi({ 'GET /api/deals': deals, 'GET /api/organizations': [], 'GET /api/contacts': noContacts })
    renderAt(<Pipeline />, { path: '/pipeline' })
    const user = userEvent.setup()

    await user.click(await screen.findByRole('button', { name: 'New deal in Proposal' }))
    const dialog = await screen.findByRole('dialog', { name: 'New deal' })
    expect(within(dialog).getByLabelText('Stage')).toHaveValue('proposal')
    expect(within(dialog).getByLabelText('Probability (%)')).toHaveValue('50')
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  test('New deal opens a deal in the New stage', async () => {
    mockApi({ 'GET /api/deals': deals, 'GET /api/organizations': [], 'GET /api/contacts': noContacts })
    renderAt(<Pipeline />, { path: '/pipeline' })
    const user = userEvent.setup()

    await user.click(screen.getByRole('button', { name: 'New deal' }))
    const dialog = await screen.findByRole('dialog', { name: 'New deal' })
    expect(within(dialog).getByLabelText('Stage')).toHaveValue('new')
  })

  test('moving a card to the next column with the keyboard saves the move', async () => {
    layOutBoard()
    let saved = deals
    const moved = vi.fn((body: unknown) => {
      saved = saved.map((d) => (d.id === 2 ? { ...d, ...(body as Pick<Deal, 'stage' | 'position'>) } : d))
      return { ...saved[1], activity_count: 0 }
    })
    mockApi({ 'GET /api/deals': () => saved, 'POST /api/deals/2/move': moved })
    renderAt(<Pipeline />, { path: '/pipeline' })
    const user = await pickUp('Support plan, $2,000')

    await user.keyboard('{ArrowRight}')
    await user.keyboard(' ')

    await vi.waitFor(() => expect(cardNames('Qualified')).toContain('Support plan'))
    expect(moved).toHaveBeenCalledWith({ stage: 'qualified', position: expect.any(Number) })
    expect(cardNames('New')).toEqual(['Website rebuild'])
    expect(within(screen.getByTestId('tile-qualified')).getByTestId('count')).toHaveTextContent('2')
  })

  test('Escape cancels a keyboard move', async () => {
    layOutBoard()
    const fetch = mockApi({ 'GET /api/deals': deals })
    renderAt(<Pipeline />, { path: '/pipeline' })
    const user = await pickUp('Support plan, $2,000')

    await user.keyboard('{ArrowRight}')
    await user.keyboard('{Escape}')

    expect(cardNames('New')).toEqual(['Website rebuild', 'Support plan'])
    expect(fetch).not.toHaveBeenCalledWith(expect.stringContaining('/move'), expect.anything())
  })

  test('dropping a card where it was saves nothing', async () => {
    layOutBoard()
    const fetch = mockApi({ 'GET /api/deals': deals })
    renderAt(<Pipeline />, { path: '/pipeline' })
    const user = await pickUp('Support plan, $2,000')

    await user.keyboard(' ')

    expect(cardNames('New')).toEqual(['Website rebuild', 'Support plan'])
    expect(fetch).not.toHaveBeenCalledWith(expect.stringContaining('/move'), expect.anything())
  })

  test('a failed move puts the card back and says so', async () => {
    layOutBoard()
    mockApi({ 'GET /api/deals': deals })
    renderAt(
      <>
        <Pipeline />
        <Toaster />
      </>,
      { path: '/pipeline' },
    )
    const user = await pickUp('Support plan, $2,000')

    await user.keyboard('{ArrowRight}')
    await user.keyboard(' ')

    expect(await screen.findByText('Couldn’t move the deal. Try again.')).toBeInTheDocument()
    expect(cardNames('New')).toEqual(['Website rebuild', 'Support plan'])
  })
})
