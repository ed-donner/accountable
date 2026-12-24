import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test, vi } from 'vitest'
import type { Deal } from '../api/client'
import { today } from '../lib/format'
import { choose, contact, deal, fakeServer, organization, show } from '../test/helpers'
import { DealForm, type DealDefaults } from './DealForm'

const novalys = { id: 1, name: 'Novalys' }
const atelier = { id: 2, name: 'Atelier' }
const lists = {
  'GET /organizations': [200, [organization(1, 'Novalys'), organization(2, 'Atelier')]],
  'GET /contacts': [
    200,
    [
      contact(1, 'Alice', { organization: atelier }),
      contact(2, 'Zoé', { organization: novalys }),
      contact(3, 'Karim', { organization: novalys }),
      contact(4, 'Sans organisation'),
    ],
  ],
} satisfies Record<string, [number, unknown]>

const open = (existing?: Deal, defaults?: DealDefaults) => {
  const onSaved = vi.fn()
  const writes = fakeServer({
    ...lists,
    'POST /deals': [201, deal(9, 'new')],
    'PATCH /deals/5': [200, deal(5, 'new')],
  })
  show(<DealForm deal={existing} defaults={defaults} onClose={vi.fn()} onSaved={onSaved} />)
  return { writes, onSaved }
}
const save = () => userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }))
const probability = () => screen.getByLabelText('Probabilité')
const options = () =>
  within(screen.getByRole('listbox'))
    .getAllByRole('option')
    .map((o) => o.textContent)

test('l’étape règle la probabilité, verrouillée si l’affaire est conclue', async () => {
  open()
  expect(probability()).toHaveValue('10')
  await choose('Étape', 'Proposition')
  expect(probability()).toHaveValue('40')
  expect(probability()).not.toHaveAttribute('readonly')
  expect(screen.getByLabelText('Conclusion prévue')).toHaveValue('')

  await choose('Étape', 'Gagnée')
  expect(probability()).toHaveValue('100')
  expect(probability()).toHaveAttribute('readonly')
  expect(screen.getByLabelText('Conclue le')).toHaveValue(today())

  await choose('Étape', 'Négociation')
  expect(probability()).toHaveValue('60')
  expect(screen.getByLabelText('Conclusion prévue')).toHaveValue('')
})

test('revenir à l’étape de départ rend la probabilité et la date de départ', async () => {
  const { writes } = open(deal(5, 'qualified', { probability: 35, close_date: '2027-02-01' }))
  await choose('Étape', 'Perdue')
  expect(probability()).toHaveValue('0')
  await choose('Étape', 'Qualifiée')
  expect(probability()).toHaveValue('35')
  expect(screen.getByLabelText('Conclusion prévue')).toHaveValue('2027-02-01')
  await userEvent.type(screen.getByLabelText('Nom'), ' bis')
  await save()
  await waitFor(() => expect(writes).toEqual([{ request: 'PATCH /deals/5', body: { name: 'Affaire 5 bis' } }]))
})

test('une affaire rouverte garde sa date', async () => {
  const { writes } = open(deal(5, 'won', { probability: 100, close_date: '2026-11-05' }))
  await choose('Étape', 'Négociation')
  expect(screen.getByLabelText('Conclusion prévue')).toHaveValue('2026-11-05')
  await save()
  await waitFor(() =>
    expect(writes[0]?.body).toEqual({ stage: 'negotiation', probability: '60', close_date: '2026-11-05' }),
  )
})

test('la valeur est envoyée telle que saisie', async () => {
  const { writes, onSaved } = open(undefined, { stage: 'proposal' })
  await userEvent.type(screen.getByLabelText('Nom'), 'Entrepôt')
  await userEvent.type(screen.getByLabelText('Valeur'), '1 234,56')
  await save()
  await waitFor(() => expect(onSaved).toHaveBeenCalled())
  expect(writes[0]).toEqual({
    request: 'POST /deals',
    body: {
      name: 'Entrepôt',
      stage: 'proposal',
      value: '1 234,56',
      probability: '40',
      close_date: null,
      organization_id: null,
      contact_id: null,
    },
  })
})

test('les contacts de l’organisation choisie sont proposés en premier', async () => {
  open(undefined, { organization_id: 1 })
  await waitFor(() => expect(screen.getByRole('combobox', { name: 'Organisation' })).toHaveTextContent('Novalys'))
  await userEvent.click(screen.getByRole('combobox', { name: 'Contact principal' }))
  await waitFor(() => expect(options()).toEqual(['Aucun', 'Karim', 'Zoé', 'Alice', 'Sans organisation']))
  expect(screen.getByText('Autres contacts')).toBeVisible()
})

test('choisir un contact remplit l’organisation seulement si elle est vide', async () => {
  open()
  await userEvent.click(screen.getByRole('combobox', { name: 'Contact principal' }))
  await userEvent.click(await screen.findByRole('option', { name: 'Zoé' }))
  const field = screen.getByRole('combobox', { name: 'Organisation' })
  expect(field).toHaveTextContent('Novalys')
  await choose('Contact principal', 'Alice')
  expect(field).toHaveTextContent('Novalys')
})
