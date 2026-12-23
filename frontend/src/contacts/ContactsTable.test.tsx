import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test, vi } from 'vitest'
import { contact, show } from '../test/helpers'
import { FilteredTable } from './ContactsTable'

const contacts = [
  contact(1, 'Alice', { status: 'customer', organization: { id: 1, name: 'Novalys' } }),
  contact(2, 'Bruno', { status: 'lead', organization: { id: 1, name: 'Novalys' } }),
  contact(3, 'Chloé', { status: 'qualified' }),
  contact(4, 'David', { status: 'lead' }),
]
const names = () => screen.queryAllByRole('row').slice(1).map((row) => within(row).getAllByRole('cell')[0]!.textContent)
const filterBy = (name: string) => userEvent.click(screen.getByRole('button', { name }))

test('filtre par statut, combiné à la recherche', async () => {
  show(<FilteredTable contacts={contacts} onEdit={vi.fn()} onDelete={vi.fn()} />)
  expect(names()).toEqual(['Alice', 'Bruno', 'Chloé', 'David'])
  await filterBy('Prospects')
  expect(names()).toEqual(['Bruno', 'David'])
  expect(screen.getByRole('button', { name: 'Prospects' })).toHaveAttribute('aria-pressed', 'true')
  await userEvent.type(screen.getByRole('searchbox'), 'novalys')
  expect(names()).toEqual(['Bruno'])
  await filterBy('Clients')
  expect(names()).toEqual(['Alice'])
  await filterBy('Qualifiés')
  expect(names()).toEqual([])
  expect(screen.getByText('Aucun résultat')).toBeVisible()
  await userEvent.clear(screen.getByRole('searchbox'))
  expect(names()).toEqual(['Chloé'])
  await filterBy('Tous')
  expect(names()).toHaveLength(4)
})

test('un statut sans contact garde le filtre visible', async () => {
  show(<FilteredTable contacts={contacts.slice(1, 2)} onEdit={vi.fn()} onDelete={vi.fn()} />)
  await filterBy('Clients')
  await filterBy('Tous')
  expect(names()).toEqual(['Bruno'])
})
