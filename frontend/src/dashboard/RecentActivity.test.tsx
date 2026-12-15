import { screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import type { TimelineEntry } from '../api/types'
import { renderAt } from '../test/render'
import { RecentActivity } from './RecentActivity'

const entry = (fields: Partial<TimelineEntry>): TimelineEntry => ({
  kind: 'activity',
  id: 1,
  at: '2026-12-09T10:00:00',
  type: 'note',
  description: 'Left a voicemail',
  follow_up_date: null,
  done: false,
  follow_up_state: null,
  added_by: 'Dana Lee',
  changed_by: 'Dana Lee',
  from_stage: null,
  to_stage: null,
  contact: { id: 7, name: 'Ada Lovelace' },
  deal: null,
  ...fields,
})

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(2026, 11, 9, 12, 0))
})
afterEach(() => vi.useRealTimers())

describe('RecentActivity', () => {
  test('says when there is no activity', () => {
    renderAt(<RecentActivity recent={[]} />)
    expect(screen.getByText('No activity yet')).toBeInTheDocument()
  })

  test('shows what happened, on which record, and when', () => {
    const recent = [
      entry({}),
      entry({
        kind: 'stage_change',
        id: 2,
        at: '2026-12-08T09:00:00',
        type: null,
        description: null,
        from_stage: 'proposal',
        to_stage: 'won',
        contact: null,
        deal: { id: 5, name: 'Big order' },
      }),
      entry({ id: 3, at: '2026-12-01T09:00:00', contact: null }),
    ]
    renderAt(<RecentActivity recent={recent} />)
    const [note, move, orphan] = screen.getAllByRole('row').slice(1)
    const [what, on, when] = within(note).getAllByRole('cell')
    expect(what).toHaveTextContent('Left a voicemail')
    expect(on).toHaveTextContent('Ada Lovelace')
    expect(when).toHaveTextContent('2 hours ago')
    expect(within(note).getByRole('link')).toHaveAttribute('href', '/contacts/7')
    expect(within(move).getByLabelText('Moved from proposal to won')).toHaveTextContent('Proposal → Won')
    expect(within(move).getByRole('link', { name: 'Big order' })).toHaveAttribute('href', '/deals/5')
    expect(move).toHaveTextContent('Yesterday')
    expect(within(orphan).queryByRole('link')).not.toBeInTheDocument()
    expect(orphan).toHaveTextContent('Dec 1')
  })
})
