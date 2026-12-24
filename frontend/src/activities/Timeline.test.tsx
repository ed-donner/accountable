import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Toaster } from 'sonner'
import { expect, test } from 'vitest'
import type { Activity } from '../api/client'
import { choose, fakeServer, show } from '../test/helpers'
import type { ActivityParent } from './ActivityForm'
import { Timeline } from './Timeline'

const activity = (id: number, description: string, fields: Partial<Activity> = {}): Activity => ({
  id,
  description,
  type: 'call',
  occurred_at: '2026-12-22T14:30:00',
  follow_up_date: null,
  done: false,
  is_overdue: false,
  contact: null,
  deal: null,
  ...fields,
})
const open = (activities: Activity[], parent: ActivityParent = { contact_id: 7 }) =>
  show(
    <>
      <Timeline activities={activities} parent={parent} />
      <Toaster />
    </>,
  )
const click = (name: string) => userEvent.click(screen.getByRole('button', { name }))
const save = () => click('Enregistrer')

test('sans activité, le dit et propose d’en ajouter', () => {
  open([])
  expect(screen.getByText('Aucune activité.')).toBeVisible()
  expect(screen.getByRole('button', { name: 'Nouvelle activité' })).toBeVisible()
})

test('une entrée montre son type, sa date, son heure et sa relance en retard', () => {
  open([activity(1, 'Devis demandé', { follow_up_date: '2026-12-20', is_overdue: true })])
  const entry = within(screen.getByRole('listitem'))
  expect(entry.getByRole('img', { name: 'Appel' })).toBeVisible()
  expect(entry.getByText('Devis demandé')).toBeVisible()
  expect(entry.getByText('22/12/2026')).toBeVisible()
  expect(entry.getByText('14:30')).toBeVisible()
  expect(entry.getByText('20/12/2026')).toBeVisible()
  expect(entry.getByText('En retard')).toBeVisible()
})

test('le nom de l’affaire figure sur la page du contact, pas sur celle de l’affaire', () => {
  const activities = [activity(1, 'Devis', { deal: { id: 3, name: 'Entrepôt' } })]
  const { unmount } = open(activities)
  expect(screen.getByRole('link', { name: 'Entrepôt' })).toHaveAttribute('href', '/affaires/3')
  unmount()
  open(activities, { deal_id: 3 })
  expect(screen.queryByRole('link', { name: 'Entrepôt' })).not.toBeInTheDocument()
})

test('un changement d’étape ne peut être ni modifié ni supprimé', () => {
  open([activity(1, 'Passée de Nouvelle à Gagnée', { type: 'stage_change' }), activity(2, 'Rappel')])
  const [change, call] = screen.getAllByRole('listitem')
  expect(within(change!).queryAllByRole('button')).toHaveLength(0)
  expect(within(call!).getAllByRole('button')).toHaveLength(2)
})

test('ajoute une activité au contact, une note par défaut', async () => {
  const writes = fakeServer({ 'POST /activities': [201, activity(9, 'Rencontre au salon')] })
  open([])
  await click('Nouvelle activité')
  expect(screen.getByRole('combobox', { name: 'Type' })).toHaveTextContent('Note')
  await userEvent.type(screen.getByLabelText('Description'), 'Rencontre au salon')
  await save()
  expect(await screen.findByText('Activité ajoutée.')).toBeVisible()
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(writes).toEqual([
    {
      request: 'POST /activities',
      body: {
        type: 'note',
        description: 'Rencontre au salon',
        occurred_at: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/),
        follow_up_date: null,
        done: false,
        contact_id: 7,
      },
    },
  ])
})

test('une modification n’envoie que les champs changés', async () => {
  const writes = fakeServer({ 'PATCH /activities/1': [200, activity(1, 'Devis')] })
  open([activity(1, 'Devis')])
  await click("Modifier l'activité : Devis")
  await choose('Type', 'E-mail')
  await save()
  expect(await screen.findByText('Activité modifiée.')).toBeVisible()
  expect(writes).toEqual([{ request: 'PATCH /activities/1', body: { type: 'email' } }])
})

test('« Relance faite » n’existe qu’avec une date de relance, que l’on peut retirer', async () => {
  const writes = fakeServer({ 'PATCH /activities/1': [200, activity(1, 'Devis')] })
  open([activity(1, 'Devis', { follow_up_date: '2026-12-28' })])
  await click("Modifier l'activité : Devis")
  expect(screen.getByRole('checkbox', { name: 'Relance faite' })).toBeVisible()
  await userEvent.clear(screen.getByLabelText('Date de relance (facultative)'))
  expect(screen.queryByRole('checkbox', { name: 'Relance faite' })).not.toBeInTheDocument()
  await save()
  await waitFor(() => expect(writes).toEqual([{ request: 'PATCH /activities/1', body: { follow_up_date: null } }]))
})

test('une saisie refusée reste affichée, avec le message près du champ', async () => {
  fakeServer({ 'POST /activities': [422, { errors: { description: 'Saisissez une description.' } }] })
  open([], { deal_id: 3 })
  await click('Nouvelle activité')
  await choose('Type', 'Appel')
  await save()
  await waitFor(() =>
    expect(screen.getByLabelText('Description')).toHaveAccessibleDescription('Saisissez une description.'),
  )
  expect(screen.getByRole('combobox', { name: 'Type' })).toHaveTextContent('Appel')
})

test('supprime une activité après confirmation', async () => {
  fakeServer({ 'DELETE /activities/1': [204] })
  open([activity(1, 'Devis')])
  await click("Supprimer l'activité : Devis")
  expect(screen.getByRole('alertdialog')).toHaveAccessibleDescription('Cette activité sera supprimée.')
  await click('Supprimer')
  expect(await screen.findByText('Activité supprimée.')).toBeVisible()
  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
})

test('annuler une suppression ferme la fenêtre sans rien supprimer', async () => {
  open([activity(1, 'Devis')])
  await click("Supprimer l'activité : Devis")
  await click('Annuler')
  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  expect(screen.getByText('Devis')).toBeVisible()
})

test.each([
  { done: false, message: 'Relance marquée comme faite.' },
  { done: true, message: 'Relance de nouveau à faire.' },
])('la case d’une relance change son état ($message)', async ({ done, message }) => {
  const relance = activity(1, 'Devis', { follow_up_date: '2026-12-28', done })
  const writes = fakeServer({ 'PATCH /activities/1': [200, { ...relance, done: !done }] })
  open([relance])
  await userEvent.click(screen.getByRole('checkbox', { name: 'Relance faite : Devis' }))
  expect(await screen.findByText(message)).toBeVisible()
  expect(writes).toEqual([{ request: 'PATCH /activities/1', body: { done: !done } }])
})

test('une relance que le serveur n’enregistre pas reste à faire, avec un message', async () => {
  fakeServer({})
  open([activity(1, 'Devis', { follow_up_date: '2026-12-28' })])
  const checkbox = screen.getByRole('checkbox', { name: 'Relance faite : Devis' })
  await userEvent.click(checkbox)
  expect(await screen.findByText(/La relance n'a pas été modifiée\. Accountable ne répond pas/)).toBeVisible()
  expect(checkbox).not.toBeChecked()
})
