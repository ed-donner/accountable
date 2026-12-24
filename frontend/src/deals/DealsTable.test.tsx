import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Toaster } from 'sonner'
import { expect, test } from 'vitest'
import type { Deal } from '../api/client'
import { deal, fakeServer, show } from '../test/helpers'
import { DealFormProvider } from './DealFormProvider'
import { DealsTable } from './DealsTable'

const deals = [
  deal(1, 'won', { name: 'Audit', value_cents: 50_000, probability: 100, close_date: '2026-12-10' }),
  deal(2, 'new', { name: 'Sans date', value_cents: 900_000, probability: 5, activity_count: 1 }),
  deal(3, 'proposal', {
    name: 'Entrepôt',
    value_cents: 123_456,
    probability: 40,
    close_date: '2026-11-05',
    is_overdue: true,
    organization: { id: 1, name: 'Novalys' },
    contact: { id: 2, name: 'Alice' },
  }),
]
const open = async (records: Deal[] = deals) => {
  fakeServer({
    'GET /deals': [200, records],
    'GET /organizations': [200, []],
    'GET /contacts': [200, []],
    'DELETE /deals/2': [204],
  })
  show(
    <DealFormProvider>
      <DealsTable />
      <Toaster />
    </DealFormProvider>,
  )
  await screen.findByText(records.length > 0 ? 'Entrepôt' : 'Aucune affaire')
}
const click = (name: string) => userEvent.click(screen.getByRole('button', { name }))
const names = () =>
  screen
    .getAllByRole('row')
    .slice(1)
    .map((row) => within(row).getAllByRole('cell')[0]!.textContent)

test('le tri initial suit la date de conclusion, les affaires sans date en dernier', async () => {
  await open()
  expect(names()).toEqual(['Entrepôt', 'Audit', 'Sans date'])
})

test.each([
  ['Nom', ['Audit', 'Entrepôt', 'Sans date']],
  ['Organisation', ['Entrepôt', 'Audit', 'Sans date']],
  ['Étape', ['Sans date', 'Entrepôt', 'Audit']],
  ['Valeur', ['Audit', 'Entrepôt', 'Sans date']],
  ['Probabilité', ['Sans date', 'Entrepôt', 'Audit']],
])('trier par %s', async (header, expected) => {
  await open()
  await click(header)
  expect(names()).toEqual(expected)
})

test('une ligne montre les valeurs mises en forme, les liens et le retard', async () => {
  await open()
  const row = screen.getByRole('row', { name: /Entrepôt/ })
  for (const text of ['Proposition', '1 234,56 €', '40 %', '05/11/2026', 'En retard']) {
    expect(row).toHaveTextContent(text)
  }
  expect(within(row).getByRole('link', { name: 'Entrepôt' })).toHaveAttribute('href', '/affaires/3')
  expect(within(row).getByRole('link', { name: 'Novalys' })).toHaveAttribute('href', '/organisations/1')
  expect(screen.getAllByText('En retard')).toHaveLength(1)
})

test.each(['entrepot', 'novalys', 'alice', 'proposition'])('la recherche « %s » trouve l’affaire', async (query) => {
  await open()
  await userEvent.type(screen.getByRole('searchbox'), query)
  expect(names()).toEqual(['Entrepôt'])
})

test('ajouter et modifier ouvrent le formulaire', async () => {
  await open()
  await click('Nouvelle affaire')
  expect(screen.getByLabelText('Nom')).toHaveValue('')
  await click('Annuler')
  await click('Modifier Entrepôt')
  expect(screen.getByLabelText('Nom')).toHaveValue('Entrepôt')
})

test('supprimer annonce la conséquence et confirme', async () => {
  await open()
  await click('Supprimer Sans date')
  expect(screen.getByRole('alertdialog')).toHaveTextContent('Son activité sera supprimée.')
  await click('Supprimer')
  expect(await screen.findByText('Affaire supprimée.')).toBeVisible()
  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
})

test('sans affaire, invite à en ajouter une', async () => {
  await open([])
  expect(screen.getByRole('button', { name: 'Nouvelle affaire' })).toBeVisible()
})
