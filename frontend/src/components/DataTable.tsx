import {
  type ColumnDef,
  type SortingState,
  createSortedRowModel,
  rowSortingFeature,
  tableFeatures,
  useTable,
} from '@tanstack/react-table'
import { ArrowDown, ArrowUp, ArrowUpDown, Pencil, Search, Trash2 } from 'lucide-react'
import { type ReactNode, useMemo, useState } from 'react'
import { plural } from '../lib/format'
import { matches } from '../lib/search'
import { type SortValue, compare, sortable } from '../lib/sort'
import { EmptyState } from './states'

interface TableRecord {
  id: number
  name: string
}

export interface Column<T> {
  id: string
  header: string
  /** Valeur de tri. Une valeur vide est toujours placée en dernier. */
  value: (record: T) => SortValue
  /** Contenu de la cellule ; par défaut, la valeur de tri. */
  render?: (record: T) => ReactNode
  numeric?: boolean
}

interface Props<T> {
  /** Doit être stable d'un affichage à l'autre, comme `columns`. */
  records: T[]
  columns: Column<T>[]
  initialSort: string
  searchFields: (record: T) => (string | null | undefined)[]
  /** Nom du tableau, pour les lecteurs d'écran. */
  label: string
  /** Filtre supplémentaire, affiché à côté de la recherche. */
  filter?: ReactNode
  /** Affiché quand il n'y a aucun enregistrement du tout. */
  empty: ReactNode
  /** Vrai si `records` est déjà réduit par `filter`. */
  isFiltered?: boolean
  onEdit: (record: T) => void
  onDelete: (record: T) => void
}

const features = tableFeatures({ rowSortingFeature, sortedRowModel: createSortedRowModel() })

export function DataTable<T extends TableRecord>(props: Props<T>) {
  const { records, columns, initialSort, searchFields, label, filter, empty, isFiltered, onEdit, onDelete } = props
  const [query, setQuery] = useState('')
  const [sorting, setSorting] = useState<SortingState>([{ id: initialSort, desc: false }])

  const found = useMemo(
    () => records.filter((record) => matches(query, searchFields(record))),
    [records, query, searchFields],
  )
  const tableColumns = useMemo(
    () =>
      columns.map(
        (column): ColumnDef<typeof features, T> => ({
          id: column.id,
          accessorFn: (record) => sortable(column.value(record)),
          sortUndefined: 'last',
          sortDescFirst: false,
          sortFn: (a, b, id) => compare(a.getValue<string | number>(id), b.getValue<string | number>(id)),
        }),
      ),
    [columns],
  )
  const table = useTable({
    features,
    columns: tableColumns,
    data: found,
    getRowId: (record) => String(record.id),
    enableSortingRemoval: false,
    enableMultiSort: false,
    state: { sorting },
    onSortingChange: setSorting,
  })

  if (records.length === 0 && !isFiltered) return <div className="panel">{empty}</div>

  return (
    <>
      <div className="toolbar">
        <div className="search">
          <Search size={16} aria-hidden />
          <input
            type="search"
            placeholder="Rechercher"
            aria-label={`Rechercher : ${label}`}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
        {filter}
        <span className="count soft" role="status">
          {plural(found.length, 'résultat')}
        </span>
      </div>
      <div className="panel table-panel">
        {found.length === 0 ? (
          <EmptyState title="Aucun résultat">
            <p>Aucun enregistrement ne correspond à votre recherche.</p>
          </EmptyState>
        ) : (
          <table className="data-table" aria-label={label}>
            <thead>
              <tr>
                {columns.map((column) => {
                  const sorted = table.getColumn(column.id)!.getIsSorted()
                  const Arrow = sorted === 'asc' ? ArrowUp : sorted === 'desc' ? ArrowDown : ArrowUpDown
                  return (
                    <th
                      key={column.id}
                      className={column.numeric ? 'numeric' : undefined}
                      aria-sort={sorted ? (sorted === 'asc' ? 'ascending' : 'descending') : undefined}
                    >
                      <button type="button" onClick={() => table.getColumn(column.id)!.toggleSorting()}>
                        {column.header}
                        <Arrow size={13} aria-hidden className={sorted ? undefined : 'idle'} />
                      </button>
                    </th>
                  )
                })}
                <th>
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {table.getRowModel().rows.map(({ id, original: record }) => (
                <tr key={id}>
                  {columns.map((column) => (
                    <td key={column.id} className={column.numeric ? 'numeric num' : undefined}>
                      {column.render ? column.render(record) : column.value(record)}
                    </td>
                  ))}
                  <td className="actions">
                    <button
                      className="icon-button"
                      type="button"
                      aria-label={`Modifier ${record.name}`}
                      title="Modifier"
                      onClick={() => onEdit(record)}
                    >
                      <Pencil size={16} aria-hidden />
                    </button>
                    <button
                      className="icon-button delete"
                      type="button"
                      aria-label={`Supprimer ${record.name}`}
                      title="Supprimer"
                      onClick={() => onDelete(record)}
                    >
                      <Trash2 size={16} aria-hidden />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  )
}
