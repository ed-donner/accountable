import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, test, vi } from 'vitest'
import type { TimelineEntry } from '../api/types'
import { mockApi, renderAt } from '../test/render'
import { ActivityForm } from './ActivityForm'

vi.mock('sonner', () => ({ toast: vi.fn() }))

const call: TimelineEntry = {
  kind: 'activity',
  id: 3,
  at: '2026-12-01T14:30:00',
  type: 'call',
  description: 'Discussed pricing',
  follow_up_date: '2026-12-08',
  done: false,
  follow_up_state: 'overdue',
  added_by: 'Dana Lee',
  changed_by: 'Dana Lee',
  from_stage: null,
  to_stage: null,
  contact: { id: 7, name: 'Ada Lovelace' },
  deal: null,
}

afterEach(() => vi.restoreAllMocks())

function setup(props: Partial<Parameters<typeof ActivityForm>[0]>, replies: Record<string, unknown> = {}) {
  const fetch = mockApi(replies)
  const onOpenChange = vi.fn()
  renderAt(<ActivityForm open onOpenChange={onOpenChange} {...props} />)
  return { user: userEvent.setup(), fetch, onOpenChange }
}

describe('ActivityForm', () => {
  test('logs an activity on the record it was opened from', async () => {
    const saved = vi.fn((body) => ({ id: 1, ...body }))
    const { user, onOpenChange } = setup({ on: { deal_id: 5 } }, { 'POST /api/activities': saved })
    expect(screen.getByRole('dialog', { name: 'Log activity' })).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: /Call/ })).toBeChecked()
    await user.click(screen.getByRole('radio', { name: /Email/ }))
    expect(screen.getByRole('radio', { name: /Email/ })).toBeChecked()
    await user.type(screen.getByLabelText(/^Description/), 'Sent the proposal')
    await user.type(screen.getByLabelText('Follow-up date'), '2026-12-20')
    expect(screen.queryByLabelText('Follow-up done')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Save' }))

    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false))
    expect(saved).toHaveBeenCalledWith({
      type: 'email',
      description: 'Sent the proposal',
      happened_at: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/),
      follow_up_date: '2026-12-20',
      done: false,
      deal_id: 5,
    })
  })

  test('requires a description and when it happened', async () => {
    const { user, fetch } = setup({ on: { contact_id: 7 } })
    await user.clear(screen.getByLabelText(/^Happened at/))
    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect(screen.getByText('Enter a description.')).toBeInTheDocument()
    expect(screen.getByText('Choose when it happened.')).toBeInTheDocument()
    expect(screen.getByLabelText(/^Description/)).toHaveAttribute('aria-invalid', 'true')
    expect(fetch).not.toHaveBeenCalled()
  })

  test('editing an activity with a follow-up can mark it done', async () => {
    const saved = vi.fn((body) => ({ id: 3, ...body }))
    const { user, onOpenChange } = setup({ activity: call }, { 'PUT /api/activities/3': saved })
    expect(screen.getByRole('dialog', { name: 'Edit activity' })).toBeInTheDocument()
    expect(screen.getByLabelText(/^Description/)).toHaveValue('Discussed pricing')
    await user.click(screen.getByLabelText('Follow-up done'))
    await user.click(screen.getByRole('button', { name: 'Save' }))

    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false))
    expect(saved).toHaveBeenCalledWith({
      type: 'call',
      description: 'Discussed pricing',
      happened_at: '2026-12-01T14:30',
      follow_up_date: '2026-12-08',
      done: true,
    })
  })

  test('removing the follow-up date clears done', async () => {
    const saved = vi.fn((body) => ({ id: 3, ...body }))
    const { user, onOpenChange } = setup({ activity: { ...call, done: true } }, { 'PUT /api/activities/3': saved })
    await user.clear(screen.getByLabelText('Follow-up date'))
    expect(screen.queryByLabelText('Follow-up done')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Save' }))

    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false))
    expect(saved).toHaveBeenCalledWith(expect.objectContaining({ follow_up_date: null, done: false }))
  })
})
