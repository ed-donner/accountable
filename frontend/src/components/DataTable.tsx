import { useMemo, type ReactNode } from 'react'
import { useSearchParams } from 'react-router'
import {
  columnFilteringFeature,
  createColumnHelper,
  createFilteredRowModel,
  createPaginatedRowModel,
  createSortedRowModel,
  globalFilteringFeature,
  rowPaginationFeature,
  rowSortingFeature,
  sortFn_alphanumeric,
  sortFn_basic,
  sortFn_datetime,
  sortFn_text,
  tableFeatures,
  useTable,
  type PaginationState,
  type RowData,
  type SortingState,
  type Updater,
} from '@tanstack/react-table'
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, Pencil, Search, Trash2 } from 'lucide-react'
import { plural } from '../lib/format'

export const PAGE_SIZE = 25

/** Case-insensitive match against every column's value (R10). */
interface SearchableCell {
  getValue: () => unknown
  row: { original: unknown }
  column: { columnDef: { meta?: { searchText?: (row: never) => string } } }
}

/** Case-insensitive match against every column's value (R10). A column whose value isn't
 * what it shows (such as a stage sorted by pipeline order) gives `meta.searchText`. */
function matchesAnyColumn(row: { getAllCells: () => SearchableCell[] }, _columnId: string, filter: unknown): boolean {
  const q = String(filter ?? '')
    .trim()
    .toLowerCase()
  if (!q) return true
  return row.getAllCells().some((cell) => {
    const custom = cell.column.columnDef.meta?.searchText
    const v = custom ? custom(cell.row.original as never) : cell.getValue()
    return v !== null && v !== undefined && String(v).toLowerCase().includes(q)
  })
}

export const tableSetup = tableFeatures({
  columnFilteringFeature,
  globalFilteringFeature,
  rowSortingFeature,
  rowPaginationFeature,
  filteredRowModel: createFilteredRowModel(),
  sortedRowModel: createSortedRowModel(),
  paginatedRowModel: createPaginatedRowModel(),
  filterFns: { anyColumn: matchesAnyColumn as never },
  sortFns: { alphanumeric: sortFn_alphanumeric, text: sortFn_text, basic: sortFn_basic, datetime: sortFn_datetime },
})

export const columnHelper = <T extends RowData>() => createColumnHelper<typeof tableSetup, T>()

function apply<T>(updater: Updater<T>, old: T): T {
  return typeof updater === 'function' ? (updater as (o: T) => T)(old) : updater
}

interface Props<T extends { id: number }> {
  data: T[]
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  columns: any[]
  noun: string
  searchLabel: string
  onOpen: (row: T) => void
  onEdit: (row: T) => void
  onDelete: (row: T) => void
  rowLabel: (row: T) => string
  toolbar?: ReactNode
  empty?: ReactNode
  rightAligned?: string[]
}

/**
 * Search, sort and paging live in the URL (?q=, ?sort=name or -name, ?page=2), so a refresh
 * keeps them (§5.3). Clicking a heading sorts, again reverses, a third time clears (R11).
 */
export function DataTable<T extends { id: number }>({
  data,
  columns,
  noun,
  searchLabel,
  onOpen,
  onEdit,
  onDelete,
  rowLabel,
  toolbar,
  empty,
  rightAligned = [],
}: Props<T>) {
  const [params, setParams] = useSearchParams()
  const q = params.get('q') ?? ''
  const sortParam = params.get('sort')
  const sorting: SortingState = useMemo(
    () => (sortParam ? [{ id: sortParam.replace(/^-/, ''), desc: sortParam.startsWith('-') }] : []),
    [sortParam],
  )
  const pageIndex = Math.max(0, Number(params.get('page') ?? '1') - 1)
  const pagination: PaginationState = { pageIndex, pageSize: PAGE_SIZE }

  const update = (changes: Record<string, string | null>) => {
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        for (const [k, v] of Object.entries(changes)) {
          if (v === null || v === '') next.delete(k)
          else next.set(k, v)
        }
        return next
      },
      { replace: true },
    )
  }

  const table = useTable({
    features: tableSetup,
    columns,
    data,
    getRowId: (row: T) => String(row.id),
    globalFilterFn: 'anyColumn',
    state: { sorting, globalFilter: q, pagination },
    onSortingChange: (u: Updater<SortingState>) => {
      const s = apply(u, sorting)[0]
      update({ sort: s ? `${s.desc ? '-' : ''}${s.id}` : null, page: null })
    },
    onPaginationChange: (u: Updater<PaginationState>) => {
      const p = apply(u, pagination)
      update({ page: p.pageIndex > 0 ? String(p.pageIndex + 1) : null })
    },
    autoResetPageIndex: false,
  } as never) as ReturnType<typeof useTable<typeof tableSetup, T>>

  const filteredCount = table.getFilteredRowModel().rows.length
  const pageCount = Math.max(1, Math.ceil(filteredCount / PAGE_SIZE))
  const rows = table.getRowModel().rows

  return (
    <div className="panel">
      <div className="table-bar">
        <label className="search">
          <Search size={16} aria-hidden />
          <span className="sr-only">{searchLabel}</span>
          <input
            type="search"
            placeholder={searchLabel}
            value={q}
            onChange={(e) => update({ q: e.target.value, page: null })}
          />
        </label>
        {toolbar}
      </div>
      <div className="table-scroll">
        <table>
          <thead>
            {table.getHeaderGroups().map((group) => (
              <tr key={group.id}>
                {group.headers.map((header) => {
                  const dir = header.column.getIsSorted()
                  const right = rightAligned.includes(header.column.id)
                  return (
                    <th
                      key={header.id}
                      className={right ? 'right' : undefined}
                      aria-sort={dir === 'asc' ? 'ascending' : dir === 'desc' ? 'descending' : 'none'}
                    >
                      <button type="button" onClick={header.column.getToggleSortingHandler()}>
                        <table.FlexRender header={header} />
                        {dir === 'asc' && <ArrowUp size={12} aria-label="sorted ascending" />}
                        {dir === 'desc' && <ArrowDown size={12} aria-label="sorted descending" />}
                      </button>
                    </th>
                  )
                })}
                <th>
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            ))}
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} className="clickable" onClick={() => onOpen(row.original)}>
                {row.getAllCells().map((cell) => (
                  <td key={cell.id} className={rightAligned.includes(cell.column.id) ? 'right' : undefined}>
                    <table.FlexRender cell={cell} />
                  </td>
                ))}
                <td className="row-actions" onClick={(e) => e.stopPropagation()}>
                  <button
                    type="button"
                    className="icon-btn"
                    aria-label={`Edit ${rowLabel(row.original)}`}
                    title="Edit"
                    onClick={() => onEdit(row.original)}
                  >
                    <Pencil size={16} />
                  </button>
                  <button
                    type="button"
                    className="icon-btn danger"
                    aria-label={`Delete ${rowLabel(row.original)}`}
                    title="Delete"
                    onClick={() => onDelete(row.original)}
                  >
                    <Trash2 size={16} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && (
          <div className="empty">
            {q ? (
              <strong>
                No {noun}s match “{q}”.
              </strong>
            ) : (
              empty
            )}
          </div>
        )}
      </div>
      <div className="table-foot">
        <span>
          {q ? `${plural(filteredCount, noun)} of ${data.length.toLocaleString('en-US')}` : plural(data.length, noun)}
        </span>
        {pageCount > 1 && (
          <div className="pager">
            <button
              type="button"
              className="icon-btn"
              aria-label="Previous page"
              disabled={pageIndex === 0}
              onClick={() => table.previousPage()}
            >
              <ChevronLeft size={16} />
            </button>
            <span>
              Page {Math.min(pageIndex + 1, pageCount)} of {pageCount}
            </span>
            <button
              type="button"
              className="icon-btn"
              aria-label="Next page"
              disabled={pageIndex + 1 >= pageCount}
              onClick={() => table.nextPage()}
            >
              <ChevronRight size={16} />
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
