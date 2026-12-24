import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test, vi } from 'vitest'
import type { Deal } from '../api/client'
import { stageLabel, stageRank } from '../lib/stages'
import { deal, show } from '../test/helpers'
import { type Column, DataTable } from './DataTable'

const columns: Column<Deal>[] = [
  { id: 'name', header: 'Nom', value: (d) => d.name },
  { id: 'stage', header: 'Étape', value: (d) => stageRank(d.stage), render: (d) => stageLabel(d.stage) },
  { id: 'value', header: 'Valeur', value: (d) => d.value_cents },
  { id: 'organization', header: 'Organisation', value: (d) => d.organization?.name },
  { id: 'close_date', header: 'Conclusion', value: (d) => d.close_date },
]
const records = [
  deal(1, 'won', { name: 'Zèbre', value_cents: 900, close_date: '2026-12-01', organization: { id: 1, name: '' } }),
  deal(2, 'new', { name: 'élan', value_cents: 10_000, organization: { id: 2, name: 'Novalys' } }),
  deal(3, 'proposal', { name: 'Écureuil', value_cents: 0, close_date: '2025-01-15' }),
  deal(4, 'lost', {
    name: 'Abeille',
    value_cents: 2_000,
    close_date: '2027-03-01',
    organization: { id: 3, name: 'Atelier' },
  }),
]
const searchFields = (d: Deal) => [d.name, d.organization?.name]

const setup = (rows = records, props = {}) =>
  show(
    <DataTable
      label="Affaires"
      records={rows}
      columns={columns}
      initialSort="name"
      searchFields={searchFields}
      empty={<p>Rien</p>}
      onEdit={vi.fn()}
      onDelete={vi.fn()}
      {...props}
    />,
  )
const names = () =>
  screen
    .getAllByRole('row')
    .slice(1)
    .map((row) => within(row).getAllByRole('cell')[0]!.textContent)
const sortBy = (header: string) => userEvent.click(screen.getByRole('button', { name: header }))

test('tri initial, puis croissant et décroissant à chaque clic', async () => {
  setup()
  expect(names()).toEqual(['Abeille', 'Écureuil', 'élan', 'Zèbre'])
  await sortBy('Nom')
  expect(names()).toEqual(['Zèbre', 'élan', 'Écureuil', 'Abeille'])
  expect(screen.getByRole('columnheader', { name: 'Nom' })).toHaveAttribute('aria-sort', 'descending')
  await sortBy('Nom')
  expect(names()[0]).toBe('Abeille')
})

test('les nombres se trient comme des nombres, zéro compris', async () => {
  setup()
  await sortBy('Valeur')
  expect(names()).toEqual(['Écureuil', 'Zèbre', 'Abeille', 'élan'])
  await sortBy('Valeur')
  expect(names()).toEqual(['élan', 'Abeille', 'Zèbre', 'Écureuil'])
})

test('les étapes suivent leur ordre métier', async () => {
  setup()
  await sortBy('Étape')
  expect(names()).toEqual(['élan', 'Écureuil', 'Zèbre', 'Abeille'])
})

test('les valeurs vides sont en dernier dans les deux sens', async () => {
  setup()
  await sortBy('Conclusion')
  expect(names()).toEqual(['Écureuil', 'Zèbre', 'Abeille', 'élan'])
  await sortBy('Conclusion')
  expect(names()).toEqual(['Abeille', 'Zèbre', 'Écureuil', 'élan'])
  await sortBy('Organisation')
  expect(names().slice(0, 2)).toEqual(['Abeille', 'élan'])
  await sortBy('Organisation')
  expect(names().slice(0, 2)).toEqual(['élan', 'Abeille'])
})

test('recherche pendant la frappe', async () => {
  setup()
  const search = screen.getByRole('searchbox')
  await userEvent.type(search, 'ecu')
  expect(names()).toEqual(['Écureuil'])
  expect(screen.getByRole('status')).toHaveTextContent('1 résultat')
  await userEvent.type(search, 'xyz')
  expect(screen.getByText('Aucun résultat')).toBeVisible()
  await userEvent.clear(search)
  expect(names()).toHaveLength(4)
})

test('tableau vide', () => {
  setup([])
  expect(screen.getByText('Rien')).toBeVisible()
  expect(screen.queryByRole('searchbox')).not.toBeInTheDocument()
})

test('actions de chaque ligne', async () => {
  const onEdit = vi.fn()
  const onDelete = vi.fn()
  setup(records, { onEdit, onDelete })
  await userEvent.click(screen.getByRole('button', { name: 'Modifier élan' }))
  await userEvent.click(screen.getByRole('button', { name: 'Supprimer Zèbre' }))
  expect(onEdit).toHaveBeenCalledWith(records[1])
  expect(onDelete).toHaveBeenCalledWith(records[0])
})
