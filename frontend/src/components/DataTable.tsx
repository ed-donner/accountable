import * as Menu from '@radix-ui/react-dropdown-menu'
import {
  columnFilteringFeature,
  createFilteredRowModel,
  createSortedRowModel,
  filterFn_includesString,
  globalFilteringFeature,
  rowSortingFeature,
  sortFn_basic,
  sortFn_text,
  tableFeatures,
  useTable,
  type ColumnDef,
  type RowData,
  type SortingState,
} from '@tanstack/react-table'
import { ArrowDown, ArrowUp, Ellipsis, Pencil, Search, Trash2 } from 'lucide-react'
import { useMemo, useState, type MouseEvent, type ReactNode } from 'react'
import { useT } from '../i18n/useT'
import './DataTable.css'

const features = tableFeatures({
  rowSortingFeature,
  columnFilteringFeature,
  globalFilteringFeature,
  sortedRowModel: createSortedRowModel(),
  filteredRowModel: createFilteredRowModel(),
  sortFns: { text: sortFn_text, basic: sortFn_basic },
  filterFns: { includesString: filterFn_includesString },
})

/** A table column. Text columns are searched; number and date columns are right-aligned in mono. */
export type Column<T> = {
  id: string
  header: string
  value: (row: T) => string | number
  cell?: (row: T) => ReactNode
  kind?: 'text' | 'number' | 'date'
  /** Sort by this instead of `value`, such as a stage's place in the pipeline. */
  sortValue?: (row: T) => number
}

type Props<T extends RowData> = {
  data: T[]
  columns: Column<T>[]
  noun: 'organization' | 'contact' | 'deal'
  defaultSort: { id: string; desc?: boolean }
  onOpen: (row: T) => void
  onEdit?: (row: T) => void
  onDelete?: (row: T) => void
  toolbar?: ReactNode
}

/** A searchable, sortable table with an actions menu on each row. */
export function DataTable<T extends RowData>({
  data,
  columns,
  noun,
  defaultSort,
  onOpen,
  onEdit,
  onDelete,
  toolbar,
}: Props<T>) {
  const { t } = useT()
  const [sorting, setSorting] = useState<SortingState>([{ id: defaultSort.id, desc: !!defaultSort.desc }])
  const [globalFilter, setGlobalFilter] = useState('')
  const tableColumns = useMemo(() => columns.map(toColumnDef), [columns])
  const table = useTable({
    features,
    columns: tableColumns,
    data,
    state: { sorting, globalFilter },
    onSortingChange: setSorting,
    onGlobalFilterChange: setGlobalFilter,
    globalFilterFn: 'includesString',
    sortDescFirst: false,
    enableSortingRemoval: false,
  })
  const rows = table.getRowModel().rows
  const hasActions = !!(onEdit || onDelete)

  const openRow = (event: MouseEvent, row: T) => {
    if ((event.target as HTMLElement).closest('a, button, [role="menuitem"]')) return
    onOpen(row)
  }

  return (
    <div className="panel data-table">
      <div className="table-toolbar">
        <div>{toolbar}</div>
        <label className="search">
          <Search size={15} aria-hidden />
          <input
            type="search"
            placeholder={t(`table.search.${noun}`)}
            aria-label={t(`table.search.${noun}`)}
            value={globalFilter}
            onChange={(e) => setGlobalFilter(e.target.value)}
          />
        </label>
      </div>
      <table>
        <thead>
          {table.getHeaderGroups().map((group) => (
            <tr key={group.id}>
              {group.headers.map((header) => {
                const sorted = header.column.getIsSorted()
                const kind = columns.find((c) => c.id === header.column.id)?.kind ?? 'text'
                return (
                  <th
                    key={header.id}
                    className={kind === 'text' ? '' : 'num'}
                    aria-sort={sorted === 'asc' ? 'ascending' : sorted === 'desc' ? 'descending' : 'none'}
                  >
                    <button type="button" className="sort" onClick={header.column.getToggleSortingHandler()}>
                      <table.FlexRender header={header} />
                      {sorted === 'asc' && <ArrowUp size={13} aria-label={t('common.ascending')} />}
                      {sorted === 'desc' && <ArrowDown size={13} aria-label={t('common.descending')} />}
                    </button>
                  </th>
                )
              })}
              {hasActions && <th aria-label={t('common.actions')} className="actions-col" />}
            </tr>
          ))}
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} className="clickable" onClick={(e) => openRow(e, row.original)}>
              {row.getAllCells().map((cell) => {
                const kind = columns.find((c) => c.id === cell.column.id)?.kind ?? 'text'
                return (
                  <td key={cell.id} className={kind === 'text' ? '' : 'num'}>
                    <table.FlexRender cell={cell} />
                  </td>
                )
              })}
              {hasActions && (
                <td className="actions-col">
                  <RowActions
                    onEdit={onEdit && (() => onEdit(row.original))}
                    onDelete={onDelete && (() => onDelete(row.original))}
                  />
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
      {data.length === 0 && (
        <div className="empty">
          <p className="serif">{t(`table.empty.${noun}`)}</p>
          <p>{t('table.emptyHint')}</p>
        </div>
      )}
      {data.length > 0 && rows.length === 0 && (
        <div className="empty">
          <p className="serif">{t('common.noMatches')}</p>
          <p>{t('table.noMatchesHint', { query: globalFilter })}</p>
        </div>
      )}
    </div>
  )
}

function toColumnDef<T extends RowData>(column: Column<T>): ColumnDef<typeof features, T> {
  const kind = column.kind ?? 'text'
  return {
    id: column.id,
    header: column.header,
    accessorFn: column.value,
    cell: ({ row }) => (column.cell ? column.cell(row.original) : column.value(row.original)),
    sortFn: column.sortValue
      ? (a, b) => column.sortValue!(a.original) - column.sortValue!(b.original)
      : kind === 'number'
        ? 'basic'
        : 'text',
    enableGlobalFilter: kind === 'text',
  }
}

function RowActions({ onEdit, onDelete }: { onEdit?: () => void; onDelete?: () => void }) {
  const { t } = useT()
  return (
    <Menu.Root modal={false}>
      <Menu.Trigger className="icon-btn" aria-label={t('common.actions')}>
        <Ellipsis size={18} />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content className="menu" align="end" sideOffset={4}>
          {onEdit && (
            <Menu.Item className="menu-item" onSelect={onEdit}>
              <Pencil size={14} /> {t('common.edit')}
            </Menu.Item>
          )}
          {onDelete && (
            <Menu.Item className="menu-item danger" onSelect={onDelete}>
              <Trash2 size={14} /> {t('common.delete')}
            </Menu.Item>
          )}
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  )
}
