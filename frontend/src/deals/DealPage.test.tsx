import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Route, Routes } from 'react-router'
import { Toaster, toast } from 'sonner'
import { afterEach, expect, test } from 'vitest'
import type { DealPage as Data } from '../api/client'
import { choose, deal, fakeServer, show } from '../test/helpers'
import { DealFormProvider } from './DealFormProvider'
import { DealPage } from './DealPage'

const lateDeal: Data = {
  ...deal(5, 'proposal', {
    name: 'Entrepôt',
    value_cents: 123_456,
    probability: 40,
    close_date: '2026-11-05',
    is_overdue: true,
    organization: { id: 1, name: 'Novalys' },
    contact: { id: 2, name: 'Alice' },
    activity_count: 5,
  }),
  activities: [],
}
const wonDeal: Data = {
  ...deal(5, 'won', { name: 'Entrepôt', probability: 100, close_date: '2026-11-05' }),
  activities: [],
}

// Un message non fermé réapparaîtrait dans le test suivant.
afterEach(() => void toast.dismiss())

const open = (shown: Data, afterSave: Data = shown) => {
  const writes = fakeServer({
    'GET /deals/5': [200, shown],
    'PATCH /deals/5': [200, afterSave],
    'DELETE /deals/5': [204],
    'GET /organizations': [200, []],
    'GET /contacts': [200, []],
  })
  show(
    <DealFormProvider>
      <Routes>
        <Route path="/affaires" element={<p>Liste des affaires</p>} />
        <Route path="/affaires/:id" element={<DealPage />} />
      </Routes>
      <Toaster />
    </DealFormProvider>,
    '/affaires/5',
  )
  return writes
}
const click = async (name: string) => userEvent.click(await screen.findByRole('button', { name }))
const detail = (label: string) => screen.getByText(label, { selector: 'dt' }).nextElementSibling

test('montre les champs, les liens et le retard', async () => {
  open(lateDeal)
  expect(await screen.findByRole('heading', { level: 1, name: 'Entrepôt' })).toBeVisible()
  expect(screen.getByText('En retard')).toBeVisible()
  expect(detail('Étape')).toHaveTextContent('Proposition')
  expect(detail('Valeur')).toHaveTextContent('1 234,56 €')
  expect(detail('Probabilité')).toHaveTextContent('40 %')
  expect(detail('Conclusion prévue')).toHaveTextContent('05/11/2026')
  expect(screen.getByRole('link', { name: 'Novalys' })).toHaveAttribute('href', '/organisations/1')
  expect(screen.getByRole('link', { name: 'Alice' })).toHaveAttribute('href', '/contacts/2')
})

test('supprimer annonce la conséquence puis revient à la liste', async () => {
  open(lateDeal)
  await click('Supprimer')
  const dialog = screen.getByRole('alertdialog', { name: 'Supprimer Entrepôt ?' })
  expect(dialog).toHaveTextContent('Ses 5 activités seront supprimées.')
  await userEvent.click(within(dialog).getByRole('button', { name: 'Supprimer' }))
  expect(await screen.findByText('Liste des affaires')).toBeVisible()
  expect(screen.getByText('Affaire supprimée.')).toBeVisible()
})

test('annuler la suppression laisse la page ouverte', async () => {
  open(lateDeal)
  await click('Supprimer')
  await click('Annuler')
  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  expect(screen.getByRole('heading', { level: 1, name: 'Entrepôt' })).toBeVisible()
})

test('rouvrir une affaire conclue propose de modifier la date gardée', async () => {
  const writes = open(wonDeal, { ...wonDeal, stage: 'negotiation', probability: 60 })
  await click('Modifier')
  expect(screen.getByLabelText('Conclue le')).toHaveValue('2026-11-05')
  await choose('Étape', 'Négociation')
  await click('Enregistrer')
  expect(await screen.findByText('Affaire rouverte. Sa date de conclusion reste le 05/11/2026.')).toBeVisible()
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  expect(writes[0]?.body).toMatchObject({ stage: 'negotiation' })

  await click('Modifier la date')
  expect(await screen.findByLabelText('Conclusion prévue')).toHaveValue('2026-11-05')
})

test('modifier une affaire ouverte ne parle pas de réouverture', async () => {
  open(lateDeal)
  await click('Modifier')
  await userEvent.type(screen.getByLabelText('Nom'), ' bis')
  await click('Enregistrer')
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  expect(screen.queryByText(/Affaire rouverte/)).not.toBeInTheDocument()
})
