import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, test, vi } from 'vitest'
import type { FollowUp } from '../api/types'
import { mockApi, renderAt } from '../test/render'
import { FollowUps } from './FollowUps'

const followUp = (fields: Partial<FollowUp>): FollowUp => ({
  id: 1,
  type: 'call',
  description: 'Chase the contract',
  follow_up_date: '2026-12-06',
  days_late: 3,
  contact: null,
  deal: { id: 5, name: 'Big order' },
  ...fields,
})

const overdue = followUp({})
const dueToday = followUp({
  id: 2,
  description: 'Send the deck',
  follow_up_date: '2026-12-09',
  days_late: 0,
  deal: null,
  contact: { id: 7, name: 'Ada Lovelace' },
})
const dueFriday = followUp({ id: 3, description: 'Book a demo', follow_up_date: '2026-12-11', days_late: 0 })

afterEach(() => vi.restoreAllMocks())

function setup(replies: Record<string, unknown> = {}) {
  mockApi(replies)
  renderAt(<FollowUps followUps={{ overdue: [overdue], upcoming: [dueToday, dueFriday] }} today="2026-12-09" />)
  return userEvent.setup()
}

describe('FollowUps', () => {
  test('says when nothing is due', () => {
    renderAt(<FollowUps followUps={{ overdue: [], upcoming: [] }} today="2026-12-09" />)
    expect(screen.getByText('No follow-ups due this week.')).toBeInTheDocument()
  })

  test('lists overdue follow-ups, then the next 7 days, each linked to its record', () => {
    setup()
    const late = within(screen.getByRole('list', { name: 'Overdue' })).getByRole('listitem')
    expect(late).toHaveTextContent('Chase the contract')
    expect(late).toHaveTextContent('3d late')
    expect(within(late).getByRole('link', { name: 'Big order' })).toHaveAttribute('href', '/deals/5')

    const [today, friday] = within(screen.getByRole('list', { name: 'Next 7 days' })).getAllByRole('listitem')
    expect(today).toHaveTextContent('Today')
    expect(within(today).getByRole('link', { name: 'Ada Lovelace' })).toHaveAttribute('href', '/contacts/7')
    expect(friday).toHaveTextContent('Dec 11')
  })

  test('ticking one marks it done', async () => {
    const saved = vi.fn((body) => ({ id: 2, ...body }))
    const user = setup({ 'PUT /api/activities/2': saved })
    await user.click(screen.getByRole('checkbox', { name: 'Mark done: Send the deck' }))
    await waitFor(() => expect(saved).toHaveBeenCalledWith({ done: true }))
  })
})
