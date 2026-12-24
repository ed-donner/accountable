import { useId, useMemo, useState, type ReactNode } from 'react'
import { flexRender, getCoreRowModel, getSortedRowModel, useReactTable, type ColumnDef, type SortingState } from '@tanstack/react-table'

export type TableColumn<T> = {
  id: string
  label: string
  value: (row: T) => string | number
  search?: (row: T) => string
  render?: (row: T) => ReactNode
}

export function tableMatches<T>(rows: T[], columns: TableColumn<T>[], search: string) {
  const terms = search.toLocaleLowerCase().trim().split(/\s+/).filter(Boolean)
  return rows.filter((row) => {
    const text = columns.map((column) => column.search?.(row) ?? column.value(row)).join(' ').toLocaleLowerCase()
    return terms.every((term) => text.includes(term))
  })
}

export function DataTable<T extends { id: number }>({ rows, columns, scope, actions, add, filter, filtered }: {
  rows: T[]; columns: TableColumn<T>[]; scope: string
  actions: (row: T) => ReactNode; add: ReactNode; filter?: ReactNode; filtered?: boolean
}) {
  const [search, setSearch] = useState('')
  const [sorting, setSorting] = useState<SortingState>([])
  const searchId = useId()
  const definitions = useMemo<ColumnDef<T>[]>(() => [
    ...columns.map((column): ColumnDef<T> => ({
      id: column.id,
      header: column.label,
      accessorFn: column.value,
      cell: ({ row }) => column.render ? column.render(row.original) : column.value(row.original) || '—',
      sortDescFirst: false,
    })),
    { id: 'actions', header: 'Actions', cell: ({ row }) => actions(row.original), enableSorting: false },
  ], [actions, columns])
  const matching = useMemo(() => tableMatches(rows, columns, search), [rows, columns, search])
  const table = useReactTable({
    columns: definitions,
    data: matching,
    getRowId: (row) => String(row.id),
    state: { sorting },
    onSortingChange: setSorting,
    enableSortingRemoval: false,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  })
  const visible = table.getRowModel().rows

  return <>
    <div className="table-controls">
      <label className="sr-only" htmlFor={searchId}>Search {scope}</label>
      <input id={searchId} type="search" placeholder={`Search ${scope}`} value={search}
        onChange={(event) => setSearch(event.target.value)} />
      {filter}
      {add}
    </div>
    {visible.length ? <div className="table-scroll"><table aria-label={scope}>
      <thead>{table.getHeaderGroups().map((group) => <tr key={group.id}>
        {group.headers.map((header) => {
          const sort = header.column.getIsSorted()
          return <th key={header.id} scope="col" aria-sort={sort === 'asc' ? 'ascending' : sort === 'desc' ? 'descending' : undefined}>
            {header.column.getCanSort() ? <button type="button" className="sort" onClick={header.column.getToggleSortingHandler()}>
              {flexRender(header.column.columnDef.header, header.getContext())}
              <span aria-hidden>{sort === 'asc' ? '↑' : sort === 'desc' ? '↓' : '↕'}</span>
            </button> : flexRender(header.column.columnDef.header, header.getContext())}
          </th>
        })}
      </tr>)}</thead>
      <tbody>{visible.map((row) => <tr key={row.id}>
        {row.getVisibleCells().map((cell) => <td key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</td>)}
      </tr>)}</tbody>
    </table></div> : <p className="empty" role="status">
      {search.trim() || filtered ? 'No matches. Clear the search or filters to see more records.' : `No ${scope} yet. Use the add button to create one.`}
    </p>}
  </>
}
