import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, test, vi } from 'vitest'
import { DataTable, type Column } from './DataTable'
import { render } from '../test/render'

type Row = { name: string; city: string; value: number }
const rows: Row[] = [
  { name: 'Bravo', city: 'Leeds', value: 300 },
  { name: 'alpha', city: 'York', value: 100 },
  { name: 'Charlie', city: 'Bath', value: 200 },
]
const columns: Column<Row>[] = [
  { id: 'name', header: 'Name', value: (r) => r.name },
  { id: 'city', header: 'City', value: (r) => r.city },
  { id: 'value', header: 'Value', value: (r) => r.value, kind: 'number' },
]

function setup(data = rows) {
  render(<DataTable data={data} columns={columns} noun="deal" defaultSort={{ id: 'name' }} onOpen={vi.fn()} />)
  return userEvent.setup()
}

const names = () =>
  screen
    .getAllByRole('row')
    .slice(1)
    .map((r) => within(r).getAllByRole('cell')[0].textContent)

describe('DataTable', () => {
  test('sorts by the default column, ignoring case', () => {
    setup()
    expect(names()).toEqual(['alpha', 'Bravo', 'Charlie'])
  })

  test('search matches any text column, ignoring case', async () => {
    const user = setup()
    await user.type(screen.getByRole('searchbox'), 'YORK')
    expect(names()).toEqual(['alpha'])
    await user.clear(screen.getByRole('searchbox'))
    await user.type(screen.getByRole('searchbox'), 'char')
    expect(names()).toEqual(['Charlie'])
  })

  test('clicking a heading sorts ascending, then descending, with the arrow', async () => {
    const user = setup()
    const heading = screen.getByRole('columnheader', { name: /Value/ })
    await user.click(within(heading).getByRole('button'))
    expect(names()).toEqual(['alpha', 'Charlie', 'Bravo'])
    expect(heading).toHaveAttribute('aria-sort', 'ascending')
    expect(within(heading).getByLabelText('ascending')).toBeInTheDocument()
    await user.click(within(heading).getByRole('button'))
    expect(names()).toEqual(['Bravo', 'Charlie', 'alpha'])
    expect(within(heading).getByLabelText('descending')).toBeInTheDocument()
  })

  test('shows "no records" when empty', () => {
    setup([])
    expect(screen.getByText('No deals yet')).toBeInTheDocument()
  })

  test('shows "no matches" when the search finds nothing', async () => {
    const user = setup()
    await user.type(screen.getByRole('searchbox'), 'zzz')
    expect(screen.getByText('No matches')).toBeInTheDocument()
    expect(screen.queryByText('No deals yet')).not.toBeInTheDocument()
  })
})
