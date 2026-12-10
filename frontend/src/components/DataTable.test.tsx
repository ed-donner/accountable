import { describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useLocation } from 'react-router'
import { columnHelper, DataTable } from './DataTable'

interface Row {
  id: number
  name: string
  city: string
  value: number
}

const h = columnHelper<Row>()
const columns = h.columns([
  h.accessor('name', { header: 'Name' }),
  h.accessor('city', { header: 'City' }),
  h.accessor('value', { header: 'Value' }),
])

const rows: Row[] = Array.from({ length: 30 }, (_, i) => ({
  id: i + 1,
  name: `Person ${String(i + 1).padStart(2, '0')}`,
  city: i % 3 === 0 ? 'Lisbon' : 'Oslo',
  value: (i * 7) % 30,
}))

/** Shows the current query string, so the tests can check what's kept in the URL. */
function Spy() {
  return <output data-testid="location">{useLocation().search}</output>
}
const search = () => screen.getByTestId('location').textContent ?? ''

function renderTable(url = '/', data = rows) {
  const handlers = { onOpen: vi.fn(), onEdit: vi.fn(), onDelete: vi.fn() }
  render(
    <MemoryRouter initialEntries={[url]}>
      <DataTable
        data={data}
        columns={columns}
        noun="person"
        searchLabel="Search people"
        rowLabel={(r: Row) => r.name}
        {...handlers}
      />
      <Spy />
    </MemoryRouter>,
  )
  return handlers
}

const bodyRows = () => screen.getAllByRole('row').slice(1)
const firstCell = () => within(bodyRows()[0]).getAllByRole('cell')[0].textContent

describe('DataTable', () => {
  it('shows 25 rows a page with the total count (R15)', async () => {
    renderTable()
    expect(bodyRows()).toHaveLength(25)
    expect(screen.getByText('30 persons')).toBeInTheDocument()
    expect(screen.getByText('Page 1 of 2')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Next page' }))
    expect(bodyRows()).toHaveLength(5)
    expect(search()).toContain('page=2')
  })

  it('searches any column, ignoring case (R10)', async () => {
    renderTable()
    await userEvent.type(screen.getByRole('searchbox', { name: 'Search people' }), 'LISBON')
    expect(bodyRows()).toHaveLength(10)
    expect(screen.getByText('10 persons of 30')).toBeInTheDocument()
    expect(search()).toContain('q=LISBON')
  })

  it('says when nothing matches', async () => {
    renderTable()
    await userEvent.type(screen.getByRole('searchbox'), 'zzz')
    expect(screen.getByText('No persons match “zzz”.')).toBeInTheDocument()
  })

  it('sorts ascending, then descending, then clears (R11)', async () => {
    renderTable()
    const heading = screen.getByRole('button', { name: 'Name' })
    await userEvent.click(heading)
    expect(screen.getByRole('columnheader', { name: /Name/ })).toHaveAttribute('aria-sort', 'ascending')
    expect(firstCell()).toBe('Person 01')
    await userEvent.click(heading)
    expect(screen.getByRole('columnheader', { name: /Name/ })).toHaveAttribute('aria-sort', 'descending')
    expect(firstCell()).toBe('Person 30')
    expect(search()).toContain('sort=-name')
    await userEvent.click(heading)
    expect(screen.getByRole('columnheader', { name: /Name/ })).toHaveAttribute('aria-sort', 'none')
    expect(search()).not.toContain('sort')
  })

  it('reads search, sort and page from the URL', () => {
    renderTable('/?q=oslo&sort=-name&page=1')
    expect(firstCell()).toBe('Person 30')
    expect(bodyRows().every((r) => r.textContent?.includes('Oslo'))).toBe(true)
  })

  it('opens a row on click, and edits or deletes without opening it (R13)', async () => {
    const h = renderTable()
    await userEvent.click(screen.getByText('Person 01'))
    expect(h.onOpen).toHaveBeenCalledWith(rows[0])
    await userEvent.click(screen.getByRole('button', { name: 'Edit Person 02' }))
    expect(h.onEdit).toHaveBeenCalledWith(rows[1])
    await userEvent.click(screen.getByRole('button', { name: 'Delete Person 03' }))
    expect(h.onDelete).toHaveBeenCalledWith(rows[2])
    expect(h.onOpen).toHaveBeenCalledTimes(1)
  })
})
