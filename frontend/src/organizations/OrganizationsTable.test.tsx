import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Toaster } from 'sonner'
import { expect, test } from 'vitest'
import type { Organization } from '../api/client'
import { fakeServer, organization, show } from '../test/helpers'
import { OrganizationsTable } from './OrganizationsTable'

const organizations = [
  organization(1, 'Novalys', {
    website: 'https://www.beta.fr',
    industry: 'Santé',
    contact_count: 3,
    open_value_cents: 123_456,
  }),
  organization(2, 'Atelier', { website: 'http://zeta.fr', industry: 'Bâtiment', contact_count: 1 }),
  organization(3, 'Maison Solène', { website: 'https://alpha.fr', open_value_cents: 900_000, contact_count: 2 }),
]
const open = async (records: Organization[] = organizations) => {
  fakeServer({ 'GET /organizations': [200, records], 'DELETE /organizations/1': [204] })
  show(
    <>
      <OrganizationsTable />
      <Toaster />
    </>,
  )
  await screen.findByText(records.length > 0 ? 'Novalys' : 'Aucune organisation')
}
const click = (name: string) => userEvent.click(screen.getByRole('button', { name }))
const names = () =>
  screen
    .getAllByRole('row')
    .slice(1)
    .map((row) => within(row).getAllByRole('cell')[0]!.textContent)

test('le tri initial suit le nom', async () => {
  await open()
  expect(names()).toEqual(['Atelier', 'Maison Solène', 'Novalys'])
})

test.each([
  ['Secteur', ['Atelier', 'Novalys', 'Maison Solène']],
  ['Site web', ['Maison Solène', 'Novalys', 'Atelier']],
  ['Contacts', ['Atelier', 'Maison Solène', 'Novalys']],
  ['Affaires ouvertes', ['Atelier', 'Novalys', 'Maison Solène']],
])('trier par %s', async (header, expected) => {
  await open()
  await click(header)
  expect(names()).toEqual(expected)
})

test('une ligne mène à la page et montre la valeur des affaires ouvertes', async () => {
  await open()
  const row = screen.getByRole('row', { name: /Novalys/ })
  expect(within(row).getByRole('link', { name: 'Novalys' })).toHaveAttribute('href', '/organisations/1')
  expect(row).toHaveTextContent('1 234,56 €')
})

test.each(['novalys', 'sante', 'beta.fr'])('la recherche « %s » trouve l’organisation', async (query) => {
  await open()
  await userEvent.type(screen.getByRole('searchbox'), query)
  expect(names()).toEqual(['Novalys'])
})

test('ajouter et modifier ouvrent le formulaire', async () => {
  await open()
  await click('Nouvelle organisation')
  expect(screen.getByLabelText('Nom')).toHaveValue('')
  await click('Annuler')
  await click('Modifier Novalys')
  expect(screen.getByLabelText('Nom')).toHaveValue('Novalys')
  await click('Annuler')
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
})

test('supprimer annonce la conséquence et confirme', async () => {
  await open()
  await click('Supprimer Novalys')
  expect(screen.getByRole('alertdialog')).toHaveTextContent('Ses 3 contacts seront conservés, sans organisation.')
  await click('Supprimer')
  expect(await screen.findByText('Organisation supprimée.')).toBeVisible()
  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
})

test('sans organisation, invite à en ajouter une', async () => {
  await open([])
  expect(screen.getByRole('button', { name: 'Nouvelle organisation' })).toBeVisible()
})
