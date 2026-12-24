import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { Toaster } from 'sonner'
import { expect, test } from 'vitest'
import { DeleteDialog } from '../components/DeleteDialog'
import { QueryView } from '../components/states'
import { contact, deal, fakeServer, organization, show } from '../test/helpers'
import { useContact, useContacts, useDeal, useDelete, useOrganization, useSaveContact } from './queries'

const ContactNames = () => (
  <QueryView query={useContacts()}>
    {(contacts) => <p>Liste : {contacts.map(({ name }) => name).join(', ') || 'vide'}</p>}
  </QueryView>
)

function ContactPage() {
  const [deleting, setDeleting] = useState(false)
  const mutation = useDelete('contacts')
  return (
    <>
      <QueryView query={useContact('1')}>{({ name }) => <h1>{name}</h1>}</QueryView>
      <button type="button" onClick={() => setDeleting(true)}>
        Ouvrir
      </button>
      {deleting && (
        <DeleteDialog
          title="Supprimer Camille Roy ?"
          consequence="Aucun autre enregistrement n'est concerné."
          successMessage="Contact supprimé."
          id={1}
          mutation={mutation}
          onClose={() => setDeleting(false)}
        />
      )}
    </>
  )
}

test('une suppression recharge les listes, mais pas la page de l’enregistrement supprimé', async () => {
  const camille = contact(1, 'Camille Roy')
  fakeServer({ 'GET /contacts': [200, [camille]], 'GET /contacts/1': [200, camille] })
  show(
    <>
      <ContactNames />
      <ContactPage />
      <Toaster />
    </>,
  )
  expect(await screen.findByText('Liste : Camille Roy')).toBeVisible()

  fakeServer({ 'DELETE /contacts/1': [204], 'GET /contacts': [200, []], 'GET /contacts/1': [404, {}] })
  await userEvent.click(screen.getByRole('button', { name: 'Ouvrir' }))
  await userEvent.click(screen.getByRole('button', { name: 'Supprimer' }))
  expect(await screen.findByText('Liste : vide')).toBeVisible()
  expect(screen.getByText('Contact supprimé.')).toBeInTheDocument()
  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  expect(screen.getByRole('heading', { name: 'Camille Roy' })).toBeVisible()
})

function AddContact() {
  const save = useSaveContact()
  return (
    <button type="button" onClick={() => save.mutate({ input: { name: 'Alix Morel' } })}>
      Ajouter
    </button>
  )
}

test('un ajout s’affiche aussitôt dans les listes ouvertes', async () => {
  fakeServer({ 'GET /contacts': [200, []] })
  show(
    <>
      <ContactNames />
      <AddContact />
    </>,
  )
  expect(await screen.findByText('Liste : vide')).toBeVisible()

  const alix = contact(2, 'Alix Morel')
  const writes = fakeServer({ 'POST /contacts': [201, alix], 'GET /contacts': [200, [alix]] })
  await userEvent.click(screen.getByRole('button', { name: 'Ajouter' }))
  expect(await screen.findByText('Liste : Alix Morel')).toBeVisible()
  expect(writes).toEqual([{ request: 'POST /contacts', body: { name: 'Alix Morel' } }])
})

test('chaque page charge son propre enregistrement', async () => {
  const Names = () => (
    <>
      <QueryView query={useOrganization('3')}>{({ name }) => <p>{name}</p>}</QueryView>
      <QueryView query={useDeal('3')}>{({ name }) => <p>{name}</p>}</QueryView>
    </>
  )
  fakeServer({
    'GET /organizations/3': [200, organization(3, 'Novalys')],
    'GET /deals/3': [200, deal(3, 'new', { name: 'Entrepôt' })],
  })
  show(<Names />)
  expect(await screen.findByText('Novalys')).toBeVisible()
  expect(await screen.findByText('Entrepôt')).toBeVisible()
})
