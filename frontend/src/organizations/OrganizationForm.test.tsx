import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test, vi } from 'vitest'
import { fakeServer, organization, show } from '../test/helpers'
import { OrganizationForm } from './OrganizationForm'

const save = () => userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }))

test('les erreurs du serveur sont près de leur champ et la saisie est conservée', async () => {
  fakeServer({
    'POST /organizations': [422, { errors: { name: 'Saisissez un nom.', website: 'Saisissez une adresse web valide.' } }],
  })
  const onClose = vi.fn()
  show(<OrganizationForm onClose={onClose} />)
  await userEvent.type(screen.getByLabelText('Site web'), 'n importe quoi')
  await userEvent.type(screen.getByLabelText('Notes'), 'À garder')
  await save()
  const name = screen.getByLabelText('Nom')
  expect(name).toHaveAccessibleDescription('Saisissez un nom.')
  expect(name).toHaveFocus()
  expect(screen.getByLabelText('Site web')).toHaveAccessibleDescription('Saisissez une adresse web valide.')
  expect(screen.getByLabelText('Site web')).toHaveValue('n importe quoi')
  expect(screen.getByLabelText('Notes')).toHaveValue('À garder')
  expect(onClose).not.toHaveBeenCalled()

  fakeServer({ 'POST /organizations': [201, organization(1, 'Novalys')] })
  await userEvent.type(name, 'Novalys')
  await save()
  expect(onClose).toHaveBeenCalledOnce()
})

test('un serveur injoignable est signalé sans fermer la fenêtre', async () => {
  fakeServer({})
  const onClose = vi.fn()
  show(<OrganizationForm onClose={onClose} />)
  await userEvent.type(screen.getByLabelText('Nom'), 'Novalys')
  await save()
  expect(await screen.findByRole('alert')).toHaveTextContent('Accountable ne répond pas.')
  expect(screen.getByLabelText('Nom')).toHaveValue('Novalys')
  expect(onClose).not.toHaveBeenCalled()
})

test('une modification n’envoie que les champs changés', async () => {
  const writes = fakeServer({ 'PATCH /organizations/4': [200, organization(4, 'Novalys')] })
  show(<OrganizationForm organization={organization(4, 'Novalys', { notes: 'Avant' })} onClose={vi.fn()} />)
  await userEvent.type(screen.getByLabelText("Secteur d'activité"), 'Transport')
  await save()
  expect(writes).toEqual([{ request: 'PATCH /organizations/4', body: { industry: 'Transport' } }])
})
