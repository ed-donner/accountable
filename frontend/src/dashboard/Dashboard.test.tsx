import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Toaster } from 'sonner'
import { expect, test } from 'vitest'
import type { Activity, DashboardData } from '../api/client'
import { DealFormProvider } from '../deals/DealFormProvider'
import { fakeServer, show } from '../test/helpers'
import { Dashboard } from './Dashboard'

const activity = (id: number, fields: Partial<Activity> = {}): Activity => ({
  id,
  type: 'call',
  description: `Activité ${id}`,
  occurred_at: '2026-12-20T14:30:00',
  follow_up_date: null,
  done: false,
  is_overdue: false,
  contact: { id: 7, name: 'Camille Roy' },
  deal: null,
  ...fields,
})
const followUp = (id: number, fields: Partial<Activity> = {}) =>
  activity(id, { follow_up_date: '2026-12-28', ...fields })

const dashboard = (fields: Partial<DashboardData> = {}): DashboardData => ({
  key_figures: { won_value_cents: 0, won_count: 0, open_value_cents: 0, expected_value_cents: 0 },
  months: [],
  funnel: [],
  follow_ups: [],
  recent_activities: [],
  ...fields,
})

const open = (fields: Partial<DashboardData> = {}) => {
  fakeServer({ 'GET /dashboard': [200, dashboard(fields)] })
  show(
    <DealFormProvider>
      <Dashboard />
      <Toaster />
    </DealFormProvider>,
  )
}
const items = async (list: string) => within(await screen.findByRole('list', { name: list })).queryAllByRole('listitem')

test('les quatre chiffres clés, arrondis à l’euro', async () => {
  open({
    key_figures: { won_value_cents: 1_234_560, won_count: 3, open_value_cents: 5_000_000, expected_value_cents: 99 },
  })
  const figure = async (label: string) => (await screen.findByText(label)).nextElementSibling
  expect(await figure('Gagné ce mois-ci')).toHaveTextContent('12 346 €')
  expect(await figure('Affaires gagnées ce mois-ci')).toHaveTextContent(/^3$/)
  expect(await figure('Pipeline ouvert')).toHaveTextContent('50 000 €')
  expect(await figure("Chiffre d'affaires attendu")).toHaveTextContent(/^1 €$/)
})

test('l’entonnoir donne la part de chaque étape par rapport à la première', async () => {
  open({
    funnel: [
      { stage: 'new', value_cents: 300_000 },
      { stage: 'qualified', value_cents: 200_000 },
      { stage: 'won', value_cents: 0 },
    ],
  })
  expect((await screen.findByText('Nouvelle')).closest('li')).toHaveTextContent('Nouvelle 100 %3 000 €')
  expect(screen.getByText('Qualifiée').closest('li')).toHaveTextContent('Qualifiée 67 %2 000 €')
  expect(screen.getByText('Gagnée').closest('li')).toHaveTextContent('Gagnée 0 %0 €')
})

test('un entonnoir sans aucune affaire affiche 0 %', async () => {
  open({ funnel: [{ stage: 'new', value_cents: 0 }] })
  expect((await screen.findByText('Nouvelle')).closest('li')).toHaveTextContent('Nouvelle 0 %0 €')
})

test('les relances en retard sont comptées et signalées', async () => {
  open({ follow_ups: [followUp(1, { follow_up_date: '2026-12-01', is_overdue: true }), followUp(2)] })
  expect(await screen.findByRole('heading', { name: 'Relances, dont 1 en retard' })).toBeVisible()
  const [late, upcoming] = await items('Relances')
  expect(late).toHaveTextContent('01/12/2026En retard')
  expect(upcoming).toHaveTextContent('28/12/2026')
  expect(upcoming).not.toHaveTextContent('En retard')
})

test('au-delà de huit relances, un bouton affiche les autres', async () => {
  open({ follow_ups: Array.from({ length: 9 }, (_, index) => followUp(index + 1)) })
  expect(await items('Relances')).toHaveLength(8)
  await userEvent.click(screen.getByRole('button', { name: 'Tout afficher (9)' }))
  expect(await items('Relances')).toHaveLength(9)
  await userEvent.click(screen.getByRole('button', { name: 'Réduire' }))
  expect(await items('Relances')).toHaveLength(8)
})

test('huit relances s’affichent sans bouton', async () => {
  open({ follow_ups: Array.from({ length: 8 }, (_, index) => followUp(index + 1)) })
  expect(await items('Relances')).toHaveLength(8)
  expect(screen.queryByRole('button', { name: /Tout afficher/ })).not.toBeInTheDocument()
})

test('une relance marquée comme faite quitte le tableau de bord', async () => {
  open({ follow_ups: [followUp(1), followUp(2)] })
  const checkbox = await screen.findByRole('checkbox', { name: 'Relance faite : Activité 1' })
  const writes = fakeServer({
    'PATCH /activities/1': [200, followUp(1, { done: true })],
    'GET /dashboard': [200, dashboard({ follow_ups: [followUp(2)] })],
  })
  await userEvent.click(checkbox)
  expect(await screen.findByText('Relance marquée comme faite.')).toBeInTheDocument()
  expect(writes).toEqual([{ request: 'PATCH /activities/1', body: { done: true } }])
  await waitFor(() => expect(checkbox).not.toBeInTheDocument())
  expect(screen.getByRole('checkbox', { name: 'Relance faite : Activité 2' })).toBeVisible()
})

test('une relance que le serveur n’a pas enregistrée reste à faire', async () => {
  open({ follow_ups: [followUp(1)] })
  const checkbox = await screen.findByRole('checkbox')
  fakeServer({})
  await userEvent.click(checkbox)
  expect(await screen.findByText(/La relance n'a pas été modifiée\./)).toBeInTheDocument()
  expect(checkbox).not.toBeChecked()
})

test('l’activité récente renvoie vers son affaire ou son contact', async () => {
  open({
    recent_activities: [
      activity(1, { type: 'stage_change', contact: null, deal: { id: 4, name: 'Entrepôt' } }),
      activity(2, { type: 'email' }),
    ],
  })
  const [change, email] = await items('Activité récente')
  expect(within(change!).getByRole('link', { name: 'Entrepôt' })).toHaveAttribute('href', '/affaires/4')
  expect(within(change!).getByRole('img', { name: "Changement d'étape" })).toBeVisible()
  expect(change).toHaveTextContent('20/12/2026')
  expect(within(email!).getByRole('link', { name: 'Camille Roy' })).toHaveAttribute('href', '/contacts/7')
})

test('sans relance ni activité, chaque liste le dit', async () => {
  open()
  expect(await screen.findByText('Aucune relance à faire.')).toBeVisible()
  expect(screen.getByRole('heading', { name: 'Relances' })).toBeVisible()
  expect(screen.getByText('Aucune activité.')).toBeVisible()
})

test('« Nouvelle affaire » ouvre le formulaire', async () => {
  open()
  await userEvent.click(screen.getByRole('button', { name: 'Nouvelle affaire' }))
  expect(await screen.findByRole('dialog', { name: 'Nouvelle affaire' })).toBeVisible()
})
