import { DndContext, KeyboardSensor, PointerSensor, useSensor, useSensors } from '@dnd-kit/core'
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, test } from 'vitest'
import type { Deal } from '../api/types'
import { renderAt } from '../test/render'
import { Column } from './Column'

const deal = (fields: Partial<Deal>): Deal => ({
  id: 5,
  name: 'Big order',
  organization_id: 1,
  organization_name: 'Acme',
  contact_id: null,
  contact_name: null,
  stage: 'proposal',
  value: 12500,
  probability: 50,
  expected_revenue: 6250,
  close_date: '2027-01-15',
  position: 0,
  late: false,
  days_late: 0,
  created_at: '2026-01-01T09:00:00',
  added_by: 'Dana Lee',
  changed_by: 'Dana Lee',
  ...fields,
})

const bigOrder = deal({})
const lateOrder = deal({ id: 6, name: 'Late order', value: 900, probability: 0, late: true, days_late: 4 })

/** A one-column board where, as on the pipeline, a pointer drag starts only after the pointer moves. */
function Board({ deals }: { deals: Deal[] }) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor),
  )
  return (
    <DndContext sensors={sensors}>
      <Column stage="proposal" deals={deals} />
    </DndContext>
  )
}

function setup(deals: Deal[]) {
  const router = renderAt(<Board deals={deals} />)
  return { router, user: userEvent.setup() }
}

describe('Column', () => {
  test('an empty column invites a drop', () => {
    setup([])
    expect(screen.getByRole('list', { name: 'Proposal column' })).toHaveTextContent('Drop a deal here')
  })

  test('shows a card for each deal with its value, close date and probability', () => {
    setup([bigOrder, lateOrder])
    const column = within(screen.getByRole('list', { name: 'Proposal column' }))
    const card = column.getByRole('button', { name: /Big order/ })
    expect(card).toHaveTextContent('Acme')
    expect(card).toHaveTextContent('$12,500')
    expect(card).toHaveTextContent('Jan 15')
    expect(within(card).getByRole('img', { name: '50% probability' })).toBeInTheDocument()
    expect(column.getByRole('button', { name: /Late order/ })).toHaveTextContent('Late · 4d')
    expect(card).not.toHaveTextContent('Late')
  })

  test('clicking a card opens the deal', async () => {
    const { router, user } = setup([bigOrder])
    await user.click(screen.getByRole('button', { name: /Big order/ }))
    expect(router.state.location.pathname).toBe('/deals/5')
  })

  test('Enter on a card opens the deal', async () => {
    const { router, user } = setup([bigOrder, lateOrder])
    screen.getByRole('button', { name: /Late order/ }).focus()
    await user.keyboard('{Enter}')
    expect(router.state.location.pathname).toBe('/deals/6')
  })
  test('Space picks a card up for a keyboard move instead of opening it', async () => {
    const { router, user } = setup([bigOrder])
    const card = screen.getByRole('button', { name: /Big order/ })
    card.focus()
    await user.keyboard(' ')
    expect(card).toHaveAttribute('aria-pressed', 'true')
    await user.keyboard('{Escape}')
    expect(card).not.toHaveAttribute('aria-pressed', 'true')
    expect(router.state.location.pathname).toBe('/')
  })
})
