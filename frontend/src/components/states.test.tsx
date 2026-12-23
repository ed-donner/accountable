import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test, vi } from 'vitest'
import { useOrganization } from '../api/queries'
import { OrganizationsTable } from '../organizations/OrganizationsTable'
import { fakeServer, organization, show } from '../test/helpers'
import { QueryView } from './states'

const Page = () => <QueryView query={useOrganization('1')}>{(data) => <p>{data.name}</p>}</QueryView>

test('chargement', () => {
  vi.stubGlobal('fetch', () => new Promise(() => {}))
  show(<Page />)
  expect(screen.getByRole('status')).toHaveTextContent('Chargement…')
})

test('enregistrement introuvable', async () => {
  fakeServer({ 'GET /organizations/1': [404, { errors: { request: '…' } }] })
  show(<Page />)
  expect(await screen.findByRole('heading', { name: 'Introuvable' })).toBeVisible()
  expect(screen.getByText("Cet enregistrement n'existe pas ou a été supprimé.")).toBeVisible()
})

test('serveur injoignable, puis de retour', async () => {
  fakeServer({ 'GET /organizations/1': [502] })
  show(<Page />)
  expect(await screen.findByRole('alert')).toHaveTextContent('Accountable ne répond pas.')
  fakeServer({ 'GET /organizations/1': [200, organization(1, 'Novalys')] })
  await userEvent.click(screen.getByRole('button', { name: 'Réessayer' }))
  expect(await screen.findByText('Novalys')).toBeVisible()
})

test('aucune donnée', async () => {
  fakeServer({ 'GET /organizations': [200, []] })
  show(<OrganizationsTable />)
  expect(await screen.findByText('Aucune organisation')).toBeVisible()
  expect(screen.getByRole('button', { name: 'Nouvelle organisation' })).toBeVisible()
})
