import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, test, vi } from 'vitest'
import type { TimelineEntry } from '../api/types'
import { mockApi, renderAt } from '../test/render'
import { Timeline } from './Timeline'

vi.mock('sonner', () => ({ toast: vi.fn() }))

const entry = (fields: Partial<TimelineEntry>): TimelineEntry => ({
  kind: 'activity',
  id: 1,
  at: '2026-12-01T14:30:00',
  type: 'call',
  description: 'Discussed pricing',
  follow_up_date: null,
  done: false,
  follow_up_state: null,
  added_by: 'Dana Lee',
  changed_by: 'Dana Lee',
  from_stage: null,
  to_stage: null,
  contact: null,
  deal: null,
  ...fields,
})

const overdueCall = entry({ id: 1, follow_up_date: '2026-12-08', follow_up_state: 'overdue' })
const doneEmail = entry({ id: 2, type: 'email', description: 'Sent terms', follow_up_date: '2026-12-02', done: true })
const stageChange = entry({
  kind: 'stage_change',
  id: 9,
  at: '2026-11-20T10:00:00',
  type: null,
  description: null,
  from_stage: 'proposal',
  to_stage: 'negotiation',
  deal: { id: 5, name: 'Big order' },
})

afterEach(() => vi.restoreAllMocks())

function setup(entries: TimelineEntry[], showDeal = false, replies: Record<string, unknown> = {}) {
  const fetch = mockApi(replies)
  renderAt(<Timeline entries={entries} showDeal={showDeal} />)
  return { user: userEvent.setup(), fetch }
}

const items = () => within(screen.getByRole('list', { name: 'Timeline' })).getAllByRole('listitem')

describe('Timeline', () => {
  test('an empty timeline invites logging an activity', () => {
    setup([])
    expect(screen.getByText('Nothing here yet')).toBeInTheDocument()
  })

  test('shows each activity with its follow-up, and stage changes with their chips', () => {
    setup([overdueCall, doneEmail, stageChange])
    const [call, email, change] = items()
    expect(call).toHaveTextContent('Discussed pricing')
    expect(call).toHaveTextContent('Dec 1, 2:30 PM')
    expect(call).toHaveTextContent('Follow up Dec 8')
    expect(within(call).getByText('Overdue')).toBeInTheDocument()
    expect(within(email).getByRole('checkbox')).toBeChecked()
    expect(email).toHaveTextContent('· Done')
    expect(change).toHaveTextContent('Moved from Proposal to Negotiation')
    expect(within(change).queryByRole('button')).not.toBeInTheDocument()
    expect(screen.queryByRole('link')).not.toBeInTheDocument()
  })

  test('each activity shows who added it, and who changed it when someone else did; stage changes show nobody', () => {
    setup([entry({ added_by: 'Dana Lee', changed_by: 'Sam Roy' }), overdueCall, stageChange])
    const [first, second, change] = items()
    expect(first).toHaveTextContent('Added by Dana Lee · Last changed by Sam Roy')
    expect(second).toHaveTextContent('Added by Dana Lee')
    expect(second).not.toHaveTextContent('Last changed by')
    expect(change).not.toHaveTextContent('Added by')
  })

  test('links each entry to its deal when asked', () => {
    setup([entry({ deal: { id: 5, name: 'Big order' } }), stageChange], true)
    const links = screen.getAllByRole('link', { name: 'Big order' })
    expect(links).toHaveLength(2)
    expect(links[0]).toHaveAttribute('href', '/deals/5')
  })

  test('ticking a follow-up marks it done', async () => {
    const saved = vi.fn((body) => ({ id: 1, ...body }))
    const { user } = setup([overdueCall], false, { 'PUT /api/activities/1': saved })
    await user.click(screen.getByRole('checkbox', { name: 'Follow-up done: Discussed pricing' }))
    await waitFor(() => expect(saved).toHaveBeenCalledWith({ done: true }))
  })

  test('Edit opens the activity form with the entry', async () => {
    const { user } = setup([overdueCall])
    await user.click(screen.getByRole('button', { name: 'Edit activity' }))
    const dialog = screen.getByRole('dialog', { name: 'Edit activity' })
    expect(within(dialog).getByLabelText(/^Description/)).toHaveValue('Discussed pricing')
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  test('Delete asks first, then deletes the activity', async () => {
    const remove = vi.fn(() => undefined)
    const { user } = setup([doneEmail], false, { 'DELETE /api/activities/2': remove })
    await user.click(screen.getByRole('button', { name: 'Delete activity' }))
    expect(screen.getByRole('alertdialog', { name: 'Delete activity' })).toHaveTextContent('Delete this email?')
    await user.click(screen.getByRole('button', { name: 'Delete' }))
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    expect(remove).toHaveBeenCalled()
  })
})
