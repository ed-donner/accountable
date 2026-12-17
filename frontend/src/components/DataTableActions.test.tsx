import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, test, vi } from 'vitest'
import { DataTable, type Column } from './DataTable'
import { render } from '../test/render'

type Row = { name: string; stage: string; rank: number }
const rows: Row[] = [
  { name: 'Alpha', stage: 'Won', rank: 3 },
  { name: 'Bravo', stage: 'New', rank: 1 },
]
const columns: Column<Row>[] = [
  { id: 'name', header: 'Name', value: (r) => r.name, cell: (r) => <a href={`#${r.name}`}>{r.name}</a> },
  { id: 'stage', header: 'Stage', value: (r) => r.stage, sortValue: (r) => r.rank },
]

function setup() {
  const handlers = { onOpen: vi.fn(), onEdit: vi.fn(), onDelete: vi.fn() }
  render(<DataTable data={rows} columns={columns} noun="deal" defaultSort={{ id: 'stage' }} {...handlers} />)
  return { user: userEvent.setup(), ...handlers }
}

const rowOf = (name: string) => screen.getByRole('link', { name }).closest('tr')!

describe('DataTable rows', () => {
  test('sorts by a column’s own order, such as stage order', () => {
    setup()
    expect(screen.getAllByRole('link').map((l) => l.textContent)).toEqual(['Bravo', 'Alpha'])
  })

  test('clicking a row opens it, but its links and buttons do not', async () => {
    const { user, onOpen } = setup()
    await user.click(within(rowOf('Alpha')).getByText('Won'))
    expect(onOpen).toHaveBeenCalledWith(rows[0])
    await user.click(screen.getByRole('link', { name: 'Bravo' }))
    await user.click(within(rowOf('Bravo')).getByRole('button', { name: 'Actions' }))
    expect(onOpen).toHaveBeenCalledTimes(1)
  })

  test('the actions menu edits and deletes the row', async () => {
    const { user, onEdit, onDelete, onOpen } = setup()
    await user.click(within(rowOf('Alpha')).getByRole('button', { name: 'Actions' }))
    await user.click(screen.getByRole('menuitem', { name: 'Edit' }))
    expect(onEdit).toHaveBeenCalledWith(rows[0])
    await user.click(within(rowOf('Bravo')).getByRole('button', { name: 'Actions' }))
    await user.click(screen.getByRole('menuitem', { name: 'Delete' }))
    expect(onDelete).toHaveBeenCalledWith(rows[1])
    expect(onOpen).not.toHaveBeenCalled()
  })
})
