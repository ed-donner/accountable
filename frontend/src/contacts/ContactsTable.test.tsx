import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Toaster } from 'sonner'
import { expect, test, vi } from 'vitest'
import { choose, contact, fakeServer, organization, show } from '../test/helpers'
import { ContactsTable, FilteredTable } from './ContactsTable'

const contacts = [
  contact(1, 'Alice', { status: 'customer', organization: { id: 1, name: 'Novalys' } }),
  contact(2, 'Bruno', { status: 'lead', organization: { id: 1, name: 'Novalys' } }),
  contact(3, 'Chloé', { status: 'qualified' }),
  contact(4, 'David', { status: 'lead' }),
]
const names = () =>
  screen
    .queryAllByRole('row')
    .slice(1)
    .map((row) => within(row).getAllByRole('cell')[0]!.textContent)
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

const openPage = (replies: Parameters<typeof fakeServer>[0] = {}) => {
  const writes = fakeServer({
    'GET /contacts': [200, contacts],
    'GET /organizations': [200, [organization(1, 'Novalys'), organization(2, 'Atelier')]],
    ...replies,
  })
  show(
    <>
      <ContactsTable />
      <Toaster />
    </>,
  )
  return writes
}
const click = async (name: string) => userEvent.click(await screen.findByRole('button', { name }))

test('sans contact, invite à ajouter le premier', async () => {
  openPage({ 'GET /contacts': [200, []] })
  expect(await screen.findByRole('heading', { name: 'Aucun contact' })).toBeVisible()
  expect(screen.getByRole('button', { name: 'Nouveau contact' })).toBeVisible()
})

test('le nom et l’organisation mènent à leur page', async () => {
  openPage()
  expect(await screen.findByRole('link', { name: 'Alice' })).toHaveAttribute('href', '/contacts/1')
  expect(screen.getAllByRole('link', { name: 'Novalys' })[0]).toHaveAttribute('href', '/organisations/1')
})

test('le tri par statut suit l’ordre métier', async () => {
  openPage()
  await click('Statut')
  const statuses = screen
    .getAllByRole('row')
    .slice(1)
    .map((row) => within(row).getByText(/^(Prospect|Qualifié|Client)$/).textContent)
  expect(statuses).toEqual(['Prospect', 'Prospect', 'Qualifié', 'Client'])
})

test('ajoute un contact, prospect par défaut, avec son organisation', async () => {
  const writes = openPage({ 'POST /contacts': [201, contact(9, 'Emma')] })
  await click('Nouveau contact')
  expect(screen.getByRole('combobox', { name: 'Statut' })).toHaveTextContent('Prospect')
  await userEvent.type(screen.getByLabelText('Nom'), 'Emma')
  await choose('Organisation', 'Atelier')
  await click('Enregistrer')
  expect(await screen.findByText('Contact ajouté.')).toBeVisible()
  expect(writes).toEqual([
    {
      request: 'POST /contacts',
      body: { name: 'Emma', email: '', phone: '', job_title: '', status: 'lead', organization_id: 2 },
    },
  ])
})

test('modifie un contact depuis sa ligne et retire son organisation', async () => {
  const writes = openPage({ 'PATCH /contacts/1': [200, contacts[0]] })
  await screen.findByRole('link', { name: 'Alice' })
  await userEvent.click(within(screen.getAllByRole('row')[1]!).getByRole('button', { name: /^Modifier/ }))
  await choose('Organisation', 'Aucune')
  await click('Enregistrer')
  await waitFor(() => expect(writes).toEqual([{ request: 'PATCH /contacts/1', body: { organization_id: null } }]))
})

test('un e-mail refusé garde la saisie, avec le message près du champ', async () => {
  const message = 'Saisissez un e-mail valide, par exemple nom@entreprise.fr.'
  openPage({ 'POST /contacts': [422, { errors: { email: message } }] })
  await click('Nouveau contact')
  await userEvent.type(screen.getByLabelText('E-mail'), 'emma@')
  await click('Enregistrer')
  await waitFor(() => expect(screen.getByLabelText('E-mail')).toHaveAccessibleDescription(message))
  expect(screen.getByLabelText('E-mail')).toHaveValue('emma@')
})

test('supprime un contact depuis sa ligne', async () => {
  openPage({ 'DELETE /contacts/4': [204] })
  await screen.findByRole('link', { name: 'David' })
  await userEvent.click(within(screen.getAllByRole('row')[4]!).getByRole('button', { name: /^Supprimer/ }))
  const dialog = screen.getByRole('alertdialog', { name: 'Supprimer David ?' })
  expect(dialog).toHaveAccessibleDescription("Aucun autre enregistrement n'est concerné.")
  await userEvent.click(within(dialog).getByRole('button', { name: 'Supprimer' }))
  expect(await screen.findByText('Contact supprimé.')).toBeVisible()
  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
})
