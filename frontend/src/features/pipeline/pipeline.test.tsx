// @vitest-environment jsdom
import { act, cleanup, render, renderHook, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, expect, it, vi } from 'vitest'
import { useToday } from '../../dates'
import { DealDate } from '../deals/screens'
import { money, type Deal } from '../deals/api'
import { proposedBoard, totalDeals, type Board } from './api'
import { Pipeline } from './Pipeline'

const proposal: Deal = {
  id: 1, name: 'Inventory rollout', organization_id: 1, organization_name: 'Northstar Supply',
  main_contact_id: null, main_contact_name: null, stage: 'Proposal', value_cents: 10_000_00,
  probability_bps: 5000, expected_close_date: '2025-02-28', actual_close_date: null, position: 0,
}
const original: Board = { deals: [proposal], totals: totalDeals([proposal]) }

it('preserves cents when optimistic totals exceed JavaScript’s safe integer range', () => {
  const deals = [1, 2, 3].map((id) => ({ ...proposal, id, value_cents: Number.MAX_SAFE_INTEGER }))
  const totals = totalDeals(deals)
  expect(money(totals.open_value_cents)).toBe('$270,215,977,642,229.73 USD')
  expect(money(totals.expected_cents)).toBe('$135,107,988,821,114.87 USD')
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

it('updates overdue labels at local midnight and on return to the app', () => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date(2025, 1, 28, 23, 59, 59, 900))
  const { result } = renderHook(useToday)
  const Label = ({ deal }: { deal: Deal }) => <DealDate deal={deal} today={useToday()} />
  const view = render(<Label deal={proposal} />)
  expect(result.current).toBe('2025-02-28')
  expect(screen.queryByText('Overdue')).toBeNull()
  act(() => vi.advanceTimersByTime(100))
  expect(result.current).toBe('2025-03-01')
  expect(screen.getByText('Overdue')).toBeTruthy()
  act(() => {
    vi.setSystemTime(new Date(2025, 1, 28, 15))
    window.dispatchEvent(new Event('focus'))
  })
  expect(result.current).toBe('2025-02-28')
  expect(screen.queryByText('Overdue')).toBeNull()
  view.rerender(<Label deal={{ ...proposal, stage: 'Won', actual_close_date: '2025-02-26' }} />)
  expect(screen.getByText('Actual')).toBeTruthy()
  expect(screen.queryByText('Overdue')).toBeNull()
})

it('shows pending totals, restores a failed move, retries, and reconciles the saved board', async () => {
  let respond: (response: Response) => void = () => {}
  const send = vi.fn(() => new Promise<Response>((resolve) => { respond = resolve }))
  vi.stubGlobal('fetch', vi.fn((_path: string, init: RequestInit) =>
    init.method === 'PUT' ? send() : Promise.resolve(Response.json(original)),
  ))
  render(<MemoryRouter><Pipeline /></MemoryRouter>)
  const user = userEvent.setup()
  const handle = await screen.findByRole('button', { name: 'Move Inventory rollout' })
  const column = (name: string) => screen.getByRole('region', { name })
  const hasCard = (name: string) => within(column(name)).queryByRole('link', { name: 'Inventory rollout' })
  expect(hasCard('Proposal')).toBeTruthy()

  handle.focus()
  await user.keyboard('[Space][ArrowRight][ArrowRight][Space]')
  expect(hasCard('Won')).toBeTruthy()
  expect(within(screen.getByRole('list', { name: 'Proposal deals' })).queryByRole('link')).toBeNull()
  expect(screen.getByText('Saving move…')).toBeTruthy()
  expect(screen.getAllByText('$0.00 USD').length).toBeGreaterThan(1)
  expect(screen.getByRole('button', { name: 'Move Inventory rollout' }).getAttribute('aria-disabled')).toBe('true')
  await user.keyboard('[Space][ArrowLeft][Space]')
  expect(send).toHaveBeenCalledTimes(1)

  await act(async () => respond(Response.json({ detail: 'Write failed' }, { status: 500 })))
  expect(hasCard('Proposal')).toBeTruthy()
  expect(hasCard('Won')).toBeNull()
  expect(screen.getByRole('alert').textContent).toContain('Write failed')

  await user.click(screen.getByRole('button', { name: 'Retry move' }))
  expect(send).toHaveBeenCalledTimes(2)
  expect(hasCard('Won')).toBeTruthy()
  const saved = proposedBoard(original, { id: 1, stage: 'Won', position: 0 }, '2025-03-01')
  await act(async () => respond(Response.json(saved)))
  expect(hasCard('Won')).toBeTruthy()
  expect(within(column('Won')).getByText('Mar 1, 2025')).toBeTruthy()
  expect(screen.queryByRole('alert')).toBeNull()
  expect(screen.queryByText('Saving move…')).toBeNull()
})
