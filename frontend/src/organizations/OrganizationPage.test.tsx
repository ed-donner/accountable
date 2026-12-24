import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Route, Routes } from 'react-router'
import { Toaster } from 'sonner'
import { expect, test } from 'vitest'
import type { OrganizationPage as Data } from '../api/client'
import { DealFormProvider } from '../deals/DealFormProvider'
import { contact, deal, fakeServer, organization, show } from '../test/helpers'
import { OrganizationPage } from './OrganizationPage'

const novalys: Data = {
  ...organization(1, 'Novalys', {
    website: 'https://novalys.fr',
    industry: 'Santé',
    notes: 'Client fidèle',
    contact_count: 1,
    deal_count: 2,
  }),
  contacts: [contact(2, 'Alice', { job_title: 'Directrice', status: 'customer' })],
  deals: [deal(3, 'won', { name: 'Audit' }), deal(4, 'new', { name: 'Entrepôt' })],
}
const bare: Data = { ...organization(1, 'Novalys'), contacts: [], deals: [] }

const open = async (shown: Data = novalys) => {
  fakeServer({
    'GET /organizations/1': [200, shown],
    'GET /organizations': [200, [organization(1, 'Novalys')]],
    'GET /contacts': [200, []],
    'DELETE /organizations/1': [204],
  })
  show(
    <DealFormProvider>
      <Routes>
        <Route path="/organisations" element={<p>Liste des organisations</p>} />
        <Route path="/organisations/:id" element={<OrganizationPage />} />
      </Routes>
      <Toaster />
    </DealFormProvider>,
    '/organisations/1',
  )
  await screen.findByRole('heading', { level: 1, name: 'Novalys' })
}
const click = (name: string) => userEvent.click(screen.getByRole('button', { name }))

test('montre les champs, les contacts et les affaires avec leurs liens', async () => {
  await open()
  expect(screen.getByText('Santé')).toBeVisible()
  expect(screen.getByText('Client fidèle')).toBeVisible()
  expect(screen.getByRole('link', { name: /novalys\.fr/ })).toHaveAttribute('href', 'https://novalys.fr')
  expect(screen.getByRole('link', { name: 'Alice' })).toHaveAttribute('href', '/contacts/2')
  expect(screen.getByRole('link', { name: 'Audit' })).toHaveAttribute('href', '/affaires/3')
  expect(screen.getByRole('link', { name: 'Entrepôt' })).toHaveAttribute('href', '/affaires/4')
})

test('sans enregistrement lié, le dit', async () => {
  await open(bare)
  expect(screen.getByText('Aucun contact.')).toBeVisible()
  expect(screen.getByText('Aucune affaire.')).toBeVisible()
})

test.each(['Nouveau contact', 'Nouvelle affaire'])('« %s » choisit déjà l’organisation', async (button) => {
  await open()
  await click(button)
  await waitFor(() => expect(screen.getByRole('combobox', { name: 'Organisation' })).toHaveTextContent('Novalys'))
})

test('modifier ouvre le formulaire rempli', async () => {
  await open()
  await click('Modifier')
  expect(screen.getByRole('dialog')).toHaveAccessibleName("Modifier l'organisation")
  expect(screen.getByLabelText('Nom')).toHaveValue('Novalys')
  await click('Annuler')
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
})

test('supprimer annonce la conséquence puis revient à la liste', async () => {
  await open()
  await click('Supprimer')
  const dialog = screen.getByRole('alertdialog', { name: 'Supprimer Novalys ?' })
  expect(dialog).toHaveTextContent('Son contact et ses 2 affaires seront conservés, sans organisation.')
  await userEvent.click(within(dialog).getByRole('button', { name: 'Supprimer' }))
  expect(await screen.findByText('Liste des organisations')).toBeVisible()
  expect(screen.getByText('Organisation supprimée.')).toBeVisible()
})
