import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Route, Routes } from 'react-router'
import { Toaster } from 'sonner'
import { expect, test } from 'vitest'
import type { ContactPage as Data } from '../api/client'
import { DealFormProvider } from '../deals/DealFormProvider'
import { contact, deal, fakeServer, organization, show } from '../test/helpers'
import { ContactPage } from './ContactPage'

const novalys = { id: 2, name: 'Novalys' }
const camille: Data = {
  ...contact(1, 'Camille Roy', {
    email: 'camille@novalys.fr',
    phone: '01 23 45 67 89',
    job_title: 'Directrice',
    status: 'customer',
    organization: novalys,
    deal_count: 2,
    activity_count: 4,
  }),
  deals: [deal(5, 'proposal', { name: 'Entrepôt', close_date: '2026-12-01', is_overdue: true })],
  activities: [],
}

const open = (data: Data = camille, replies: Parameters<typeof fakeServer>[0] = {}) => {
  const writes = fakeServer({
    'GET /contacts/1': [200, data],
    'GET /contacts': [200, [contact(1, 'Camille Roy', { organization: novalys })]],
    'GET /organizations': [200, [organization(2, 'Novalys'), organization(3, 'Atelier')]],
    ...replies,
  })
  show(
    <DealFormProvider>
      <Routes>
        <Route path="/contacts" element={<p>Liste des contacts</p>} />
        <Route path="/contacts/:id" element={<ContactPage />} />
      </Routes>
      <Toaster />
    </DealFormProvider>,
    '/contacts/1',
  )
  return writes
}
const click = async (name: string) => userEvent.click(await screen.findByRole('button', { name }))

test('montre les champs, l’organisation, les affaires et la chronologie', async () => {
  open()
  expect(await screen.findByRole('heading', { name: 'Camille Roy' })).toBeVisible()
  expect(document.title).toBe('Camille Roy · Accountable')
  expect(screen.getByText('Client')).toBeVisible()
  expect(screen.getByText('Directrice')).toBeVisible()
  expect(screen.getByText('01 23 45 67 89')).toBeVisible()
  expect(screen.getByRole('link', { name: 'camille@novalys.fr' })).toHaveAttribute('href', 'mailto:camille@novalys.fr')
  expect(screen.getByRole('link', { name: 'Novalys' })).toHaveAttribute('href', '/organisations/2')
  expect(screen.getByRole('link', { name: 'Entrepôt' })).toHaveAttribute('href', '/affaires/5')
  expect(screen.getByText('En retard')).toBeVisible()
  expect(screen.getByRole('heading', { name: 'Chronologie' })).toBeVisible()
})

test('un champ vide affiche un tiret', async () => {
  open({ ...contact(1, 'Camille Roy'), deals: [], activities: [] })
  await screen.findByRole('heading', { name: 'Camille Roy' })
  expect(screen.getAllByRole('definition').map((field) => field.textContent)).toEqual(['–', '–', '–', '–'])
  expect(screen.getByText('Aucune affaire.')).toBeVisible()
})

test('un contact introuvable le dit', async () => {
  open(camille, { 'GET /contacts/1': [404, { errors: {} }] })
  expect(await screen.findByRole('heading', { name: 'Introuvable' })).toBeVisible()
})

test('une nouvelle affaire a déjà le contact et son organisation', async () => {
  open()
  await click('Nouvelle affaire')
  await waitFor(() =>
    expect(screen.getByRole('combobox', { name: 'Contact principal' })).toHaveTextContent('Camille Roy'),
  )
  expect(screen.getByRole('combobox', { name: 'Organisation' })).toHaveTextContent('Novalys')
})

test('modifie le contact en n’envoyant que les champs changés', async () => {
  const writes = open(camille, { 'PATCH /contacts/1': [200, camille] })
  await click('Modifier')
  const phone = screen.getByLabelText('Téléphone')
  await userEvent.clear(phone)
  await userEvent.type(phone, '06 00 00 00 00')
  await click('Enregistrer')
  expect(await screen.findByText('Contact modifié.')).toBeVisible()
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(writes).toEqual([{ request: 'PATCH /contacts/1', body: { phone: '06 00 00 00 00' } }])
})

test('annonce les conséquences d’une suppression, puis revient à la liste', async () => {
  open(camille, { 'DELETE /contacts/1': [204] })
  await click('Supprimer')
  const dialog = screen.getByRole('alertdialog', { name: 'Supprimer Camille Roy ?' })
  expect(dialog).toHaveAccessibleDescription(
    'Ses 2 affaires seront conservées, sans contact principal. Ses 4 activités seront supprimées.',
  )
  await userEvent.click(within(dialog).getByRole('button', { name: 'Supprimer' }))
  expect(await screen.findByText('Liste des contacts')).toBeVisible()
  expect(await screen.findByText('Contact supprimé.')).toBeVisible()
})

test('une suppression refusée laisse la page ouverte, avec le message', async () => {
  open()
  await click('Supprimer')
  const dialog = screen.getByRole('alertdialog')
  await userEvent.click(within(dialog).getByRole('button', { name: 'Supprimer' }))
  expect(await within(dialog).findByRole('alert')).toHaveTextContent('Accountable ne répond pas.')
  await userEvent.click(within(dialog).getByRole('button', { name: 'Annuler' }))
  expect(screen.getByRole('heading', { name: 'Camille Roy' })).toBeVisible()
})
