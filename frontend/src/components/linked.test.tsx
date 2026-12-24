import { screen, within } from '@testing-library/react'
import { expect, test } from 'vitest'
import { contact, deal, show } from '../test/helpers'
import { LinkedContacts, LinkedDeals } from './linked'

test('chaque affaire liée montre son étape, sa valeur, sa date et son retard', () => {
  show(
    <LinkedDeals
      deals={[
        deal(1, 'proposal', { name: 'Entrepôt', value_cents: 123_456, close_date: '2026-12-01', is_overdue: true }),
        deal(2, 'won', { name: 'Flotte', close_date: '2026-11-15' }),
        deal(3, 'new', { name: 'Audit' }),
      ]}
    />,
  )
  const [late, won, undated] = screen.getAllByRole('listitem')
  expect(within(late!).getByRole('link', { name: 'Entrepôt' })).toHaveAttribute('href', '/affaires/1')
  expect(late).toHaveTextContent('Conclusion prévue 01/12/2026')
  expect(late).toHaveTextContent('En retard')
  expect(late).toHaveTextContent('Proposition')
  expect(late).toHaveTextContent('1 234,56 €')
  expect(won).toHaveTextContent('Conclue le 15/11/2026')
  expect(won).not.toHaveTextContent('En retard')
  expect(undated).not.toHaveTextContent('Conclusion')
})

test('chaque contact lié montre son poste et son statut', () => {
  show(
    <LinkedContacts
      contacts={[
        contact(5, 'Camille Roy', { job_title: 'Directrice', status: 'customer' }),
        contact(6, 'Alix Morel', { status: 'lead' }),
      ]}
    />,
  )
  const [customer, lead] = screen.getAllByRole('listitem')
  expect(within(customer!).getByRole('link', { name: 'Camille Roy' })).toHaveAttribute('href', '/contacts/5')
  expect(customer).toHaveTextContent('Directrice')
  expect(customer).toHaveTextContent('Client')
  expect(lead).toHaveTextContent('Prospect')
})

test('une liste vide le dit', () => {
  show(
    <>
      <LinkedDeals deals={[]} />
      <LinkedContacts contacts={[]} />
    </>,
  )
  expect(screen.getByText('Aucune affaire.')).toBeVisible()
  expect(screen.getByText('Aucun contact.')).toBeVisible()
})
