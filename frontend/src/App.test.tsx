import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, test, vi } from 'vitest'
import { App } from './App'
import { fakeServer } from './test/helpers'

const dashboard = {
  key_figures: { won_value_cents: 0, won_count: 0, open_value_cents: 0, expected_value_cents: 0 },
  months: [],
  funnel: [],
  follow_ups: [],
  recent_activities: [],
}

const visit = (path: string) =>
  act(async () => {
    window.history.pushState(null, '', path)
    window.dispatchEvent(new PopStateEvent('popstate'))
  })

beforeEach(async () => {
  // jsdom ne sait pas faire défiler la page.
  vi.stubGlobal('scrollTo', () => {})
  fakeServer({
    'GET /dashboard': [200, dashboard],
    'GET /organizations': [200, []],
    'GET /contacts': [200, []],
    'GET /deals': [200, []],
  })
  render(<App />)
  await visit('/')
})

test.each([
  ['Organisations', '/organisations'],
  ['Contacts', '/contacts'],
  ['Affaires', '/affaires'],
  ['Pipeline', '/pipeline'],
])('la section %s a son adresse, son titre et se voit active', async (label, path) => {
  await userEvent.click(screen.getByRole('link', { name: label }))
  expect(await screen.findByRole('heading', { level: 1, name: label })).toBeVisible()
  expect(window.location.pathname).toBe(path)
  expect(document.title).toBe(`${label} · Accountable`)
  expect(screen.getByRole('link', { current: 'page' })).toHaveTextContent(label)
})

test('l’accueil est le tableau de bord, et Retour y ramène', async () => {
  const active = () => screen.getByRole('link', { current: 'page' })
  expect(active()).toHaveTextContent('Tableau de bord')
  await userEvent.click(screen.getByRole('link', { name: 'Contacts' }))
  expect(active()).toHaveTextContent('Contacts')
  act(() => window.history.back())
  await waitFor(() => expect(active()).toHaveTextContent('Tableau de bord'))
})

test('une adresse inconnue le dit et mène au tableau de bord', async () => {
  await visit('/inconnue')
  expect(screen.getByText("Cette page n'existe pas.")).toBeVisible()
  expect(screen.getByRole('link', { name: 'Revenir au tableau de bord' })).toHaveAttribute('href', '/')
})
