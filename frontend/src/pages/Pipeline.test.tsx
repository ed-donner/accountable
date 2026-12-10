import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import type { Announcements, DndContextProps, KeyboardCoordinateGetter } from '@dnd-kit/core'
import { deal, meta } from '../test/fixtures'
import { mockApi, renderWithApp } from '../test/render'
import { Pipeline } from './Pipeline'
import { Board, boardKeyboardCoordinates, columnId } from './pipeline/Board'

// jsdom has no layout, so a real drag can't be simulated. The board's own logic is tested by
// calling the handlers it gives dnd-kit, the way dnd-kit calls them during a drag.
const dnd = vi.hoisted(() => ({ props: null as DndContextProps | null }))
vi.mock('@dnd-kit/core', async (importOriginal) => {
  const real = await importOriginal<typeof import('@dnd-kit/core')>()
  return {
    ...real,
    DndContext: (props: DndContextProps) => {
      dnd.props = props
      return <real.DndContext {...props} />
    },
  }
})

afterEach(() => vi.unstubAllGlobals())

const deals = [
  deal({ id: 1, name: 'Alpha', stage: 'new', position: 0, value: 1000, probability: 10, expected_value: 100 }),
  deal({ id: 2, name: 'Bravo', stage: 'new', position: 1, value: 3000, probability: 10, expected_value: 300 }),
  deal({ id: 3, name: 'Charlie', stage: 'proposal', position: 0, value: 2000, probability: 50, expected_value: 1000 }),
  deal({ id: 4, name: 'Delta', stage: 'won', position: 0, value: 9000, probability: 100, expected_value: 9000 }),
]

const event = (active: number, over?: number | string) =>
  ({
    active: { id: active },
    over: over === undefined ? null : { id: over },
  }) as never

function renderBoard() {
  const onMove = vi.fn()
  const onAdd = vi.fn()
  render(
    <MemoryRouter initialEntries={['/pipeline']}>
      <Routes>
        <Route path="/pipeline" element={<Board deals={deals} onMove={onMove} onAdd={onAdd} />} />
        <Route path="/deals/:id" element={<p>Deal page</p>} />
      </Routes>
    </MemoryRouter>,
  )
  const props = () => dnd.props!
  return { onMove, onAdd, props }
}

const column = (name: string) => screen.getByRole('region', { name: `${name} column` })
const cardNames = (name: string) =>
  within(column(name))
    .queryAllByRole('button', { name: /Press Space to move/ })
    .map((b) => b.getAttribute('aria-label')!.split('.')[0])

describe('Board (R70–R75)', () => {
  it('shows six columns with their counts, totals and, for open stages, expected revenue (R73)', () => {
    renderBoard()
    for (const s of ['New', 'Qualified', 'Proposal', 'Negotiation', 'Won', 'Lost'])
      expect(column(s)).toBeInTheDocument()
    expect(within(column('New')).getByTestId('column-count')).toHaveTextContent('2')
    expect(within(column('New')).getByTestId('column-value')).toHaveTextContent('$4,000 USD')
    expect(within(column('New')).getByTestId('column-expected')).toHaveTextContent('$400 USD')
    expect(within(column('Won')).queryByTestId('column-expected')).toBeNull()
    expect(cardNames('New')).toEqual(['Alpha', 'Bravo'])
  })

  it('reports a drop in another column with its stage and place (R72)', () => {
    const { onMove, props } = renderBoard()
    act(() => props().onDragStart!(event(1)))
    act(() => props().onDragOver!(event(1, 3)))
    expect(cardNames('Proposal')).toEqual(['Alpha', 'Charlie'])
    // Once the card has moved into the column, dnd-kit reports its own new slot as the target.
    act(() => props().onDragEnd!(event(1, 1)))
    expect(onMove).toHaveBeenCalledWith({ id: 1, stage: 'proposal', index: 0 })
  })

  it('drops at the end of an empty column', () => {
    const { onMove, props } = renderBoard()
    act(() => props().onDragStart!(event(2)))
    act(() => props().onDragOver!(event(2, columnId('lost'))))
    act(() => props().onDragEnd!(event(2, columnId('lost'))))
    expect(onMove).toHaveBeenCalledWith({ id: 2, stage: 'lost', index: 0 })
  })

  it('reorders within a column (R72)', () => {
    const { onMove, props } = renderBoard()
    act(() => props().onDragStart!(event(1)))
    act(() => props().onDragOver!(event(1, 2)))
    act(() => props().onDragEnd!(event(1, 2)))
    expect(onMove).toHaveBeenCalledWith({ id: 1, stage: 'new', index: 1 })
  })

  it('saves nothing when a card lands where it started, outside the board, or the drag is cancelled', () => {
    const { onMove, props } = renderBoard()
    act(() => props().onDragStart!(event(1)))
    act(() => props().onDragOver!(event(1)))
    act(() => props().onDragEnd!(event(1, 1)))
    act(() => props().onDragStart!(event(2)))
    act(() => props().onDragEnd!(event(2)))
    act(() => props().onDragStart!(event(3)))
    act(() => props().onDragOver!(event(3, 1)))
    act(() => props().onDragCancel!(event(3)))
    expect(onMove).not.toHaveBeenCalled()
    expect(cardNames('Proposal')).toEqual(['Charlie'])
  })

  it('tells screen reader users what is happening (R75)', () => {
    const { props } = renderBoard()
    const say = props().accessibility!.announcements as Announcements
    expect(say.onDragStart({ active: { id: 1 } } as never)).toBe('Picked up Alpha in New, position 1 of 2.')
    expect(say.onDragOver({ active: { id: 1 }, over: { id: columnId('won') } } as never)).toBe('Alpha is over Won.')
    expect(say.onDragOver({ active: { id: 1 }, over: null } as never)).toBe('Alpha is not over a column.')
    expect(say.onDragOver({ active: { id: 1 }, over: { id: 99 } } as never)).toBe('Alpha is over nowhere.')
    expect(say.onDragEnd({ active: { id: 3 }, over: { id: 3 } } as never)).toBe(
      'Dropped Charlie in Proposal, position 1 of 1.',
    )
    expect(say.onDragEnd({ active: { id: 99 }, over: null } as never)).toBe('Dropped Deal.')
    expect(say.onDragCancel({ active: { id: 4 } } as never)).toBe('Cancelled. Delta is back where it was.')
  })

  it('opens a deal with a click or Enter, and adds a deal in a column', async () => {
    const { onAdd } = renderBoard()
    await userEvent.click(screen.getByRole('button', { name: 'Add deal in Won' }))
    expect(onAdd).toHaveBeenCalledWith('won')
    screen.getByRole('button', { name: /^Bravo\./ }).focus()
    await userEvent.keyboard('{Enter}')
    expect(await screen.findByText('Deal page')).toBeInTheDocument()
  })

  it('opens a deal with a click', async () => {
    renderBoard()
    await userEvent.click(screen.getByRole('button', { name: /^Charlie\./ }))
    expect(await screen.findByText('Deal page')).toBeInTheDocument()
  })
})

describe('boardKeyboardCoordinates (R75)', () => {
  const rect = (left: number) => ({ left, top: 10, width: 100, height: 400, right: left + 100, bottom: 410 })
  const droppableRects = new Map([
    [columnId('new'), rect(0)],
    [columnId('qualified'), rect(110)],
  ])
  const call = (code: string, left: number | null) => {
    const ev = new KeyboardEvent('keydown', { code, cancelable: true })
    const args = {
      active: 1,
      currentCoordinates: { x: 0, y: 0 },
      context: { collisionRect: left === null ? null : rect(left), droppableRects },
    } as unknown as Parameters<KeyboardCoordinateGetter>[1]
    return boardKeyboardCoordinates(ev, args)
  }

  it('moves to the neighbouring column with Left and Right', () => {
    expect(call('ArrowRight', 0)).toEqual({ x: 110, y: 10 })
    expect(call('ArrowLeft', 110)).toEqual({ x: 0, y: 10 })
  })

  it('stays put past the last column, or when the card is not over one', () => {
    expect(call('ArrowLeft', 0)).toBeUndefined()
    expect(call('ArrowRight', 500)).toBeUndefined()
    expect(call('ArrowRight', null)).toBeUndefined()
  })
})

describe('Pipeline page', () => {
  function setup(routes: Record<string, unknown> = {}) {
    mockApi({ 'GET /deals': deals, 'GET /meta': meta, 'GET /organizations': [], 'GET /contacts': [], ...routes })
    renderWithApp(<Pipeline />, '/pipeline')
  }

  it('shows the open value and expected revenue of the whole board (R73)', async () => {
    setup()
    await waitFor(() => expect(screen.getByTestId('board-value')).toHaveTextContent('$6,000 USD'))
    expect(screen.getByTestId('board-expected')).toHaveTextContent('$1,400 USD')
  })

  it('adds a deal anywhere, or fixed to a column (R74)', async () => {
    setup()
    await screen.findByRole('region', { name: 'New column' })
    await userEvent.click(screen.getByRole('button', { name: 'Add deal' }))
    expect(screen.getByRole('dialog', { name: 'Add deal' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    await userEvent.click(screen.getByRole('button', { name: 'Add deal in Negotiation' }))
    expect(screen.getByRole('dialog', { name: 'Add deal in Negotiation' })).toBeInTheDocument()
    expect(screen.getByLabelText(/Stage/)).toHaveValue('Negotiation')
  })

  it('saves a move through the move endpoint', async () => {
    const fetch = vi.fn()
    setup({
      'POST /deals/1/move': (init: RequestInit | undefined) => {
        fetch(JSON.parse(String(init?.body)))
        return deals[0]
      },
    })
    await screen.findByRole('region', { name: 'New column' })
    // Read the handlers again after each step: they see the board's state at that moment.
    act(() => dnd.props!.onDragStart!(event(1)))
    act(() => dnd.props!.onDragOver!(event(1, 3)))
    act(() => dnd.props!.onDragEnd!(event(1, 1)))
    await waitFor(() => expect(fetch).toHaveBeenCalledWith({ stage: 'proposal', index: 0 }))
  })

  it('says so when the deals cannot be loaded', async () => {
    setup({ 'GET /deals': () => new Response('{}', { status: 500 }) })
    expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong.')
  })
})
