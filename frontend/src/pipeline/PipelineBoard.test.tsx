import { act, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Route, Routes } from 'react-router'
import { Toaster, toast } from 'sonner'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import type { Deal } from '../api/client'
import { DealFormProvider } from '../deals/DealFormProvider'
import { deal, fakeServer, show } from '../test/helpers'
import { PipelineBoard } from './PipelineBoard'

const audit = deal(5, 'won', {
  name: 'Audit',
  position: 0,
  value_cents: 500_000,
  probability: 100,
  close_date: '2026-11-05',
})
const deals = [
  deal(1, 'new', { name: 'Refonte', position: 0, value_cents: 100_000, probability: 10 }),
  deal(2, 'new', { name: 'Contrat', position: 1, value_cents: 200_000, probability: 10 }),
  deal(3, 'qualified', {
    name: 'Entrepôt',
    position: 0,
    value_cents: 300_000,
    probability: 20,
    close_date: '2026-11-05',
    is_overdue: true,
    organization: { id: 1, name: 'Novalys' },
  }),
  deal(4, 'negotiation', { name: 'Stocks', position: 0, value_cents: 400_000, probability: 60 }),
  audit,
]

/** jsdom ne place rien à l'écran : des colonnes côte à côte, et leurs cartes l'une sous l'autre. */
function layout(element: Element): DOMRect {
  const index = (all: Iterable<Element>) => [...all].indexOf(element)
  if (element.matches('.column')) {
    return new DOMRect(index(document.querySelectorAll('.column')) * 200, 0, 180, 600)
  }
  if (element.matches('article')) {
    const column = element.closest('.column')!
    return new DOMRect(layout(column).left + 10, 100 + index(column.querySelectorAll('article')) * 100, 160, 80)
  }
  // La carte qui suit le déplacement remplit un cadre placé par dnd-kit.
  if (element.matches('.floating')) return layout(element.parentElement!)
  const { left, top, width, height } = getComputedStyle(element)
  return new DOMRect(parseFloat(left) || 0, parseFloat(top) || 0, parseFloat(width) || 0, parseFloat(height) || 0)
}
beforeEach(() => {
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    return layout(this)
  })
})

// Un message non fermé réapparaîtrait dans le test suivant.
afterEach(() => void toast.dismiss())

const open = async (move: [number, unknown] = [200, { ...deals[0], activities: [] }]) => {
  const replies: Record<string, [number, unknown]> = {
    'GET /deals': [200, deals],
    'GET /organizations': [200, []],
    'GET /contacts': [200, []],
  }
  for (const { id } of deals) replies[`POST /deals/${id}/move`] = move
  const writes = fakeServer(replies)
  show(
    <DealFormProvider>
      <Routes>
        <Route path="/pipeline" element={<PipelineBoard />} />
        <Route path="/affaires/:id" element={<p>Page de l’affaire</p>} />
      </Routes>
      <Toaster />
    </DealFormProvider>,
    '/pipeline',
  )
  await screen.findByRole('article', { name: 'Refonte' })
  const serverReturns = (saved: Deal[]) => {
    replies['GET /deals'] = [200, saved]
  }
  return { writes, serverReturns }
}

/** Retient la réponse aux déplacements, pour observer l'écran avant qu'elle n'arrive. */
function holdMoves() {
  const answer = globalThis.fetch
  let release = () => {}
  const held = new Promise<void>((resolve) => (release = resolve))
  vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
    if (url.endsWith('/move')) await held
    return answer(url, init)
  })
  return () => release()
}

const column = (name: string) => screen.getByRole('region', { name })
const cards = (name: string) =>
  within(column(name))
    .queryAllByRole('article')
    .map((card) => card.getAttribute('aria-label'))

async function press(...keys: string[]) {
  for (const key of keys) {
    await userEvent.keyboard(`[${key}]`)
    // dnd-kit écoute le clavier et mesure les cartes juste après.
    await act(() => new Promise((resolve) => setTimeout(resolve, 60)))
  }
}
async function take(name: string) {
  act(() => screen.getByRole('button', { name: `Déplacer ${name}` }).focus())
  await press('Space')
}

test('les colonnes et l’en-tête montrent les totaux', async () => {
  await open()
  const regions = screen.getAllByRole('region').map((region) => region.getAttribute('aria-label')!)
  const stages = ['Nouvelle', 'Qualifiée', 'Proposition', 'Négociation', 'Gagnée', 'Perdue']
  expect(regions.filter((name) => stages.includes(name))).toEqual(stages)
  expect(column('Nouvelle')).toHaveTextContent('Nouvelle23 000 €Attendu 300 €')
  // Les affaires conclues ne comptent pas dans l'en-tête.
  expect(screen.getByText('Affaires ouvertes').nextElementSibling).toHaveTextContent('10 000 €')
  expect(screen.getByText("Chiffre d'affaires attendu").nextElementSibling).toHaveTextContent('3 300 €')
})

test('une carte montre l’affaire et son retard', async () => {
  await open()
  const card = screen.getByRole('article', { name: 'Entrepôt' })
  for (const text of ['Novalys', '3 000,00 €', '20 %', 'Prévue 05/11/2026', 'En retard']) {
    expect(card).toHaveTextContent(text)
  }
  expect(screen.getByRole('article', { name: 'Audit' })).toHaveTextContent('Conclue 05/11/2026')
  expect(screen.getAllByText('En retard')).toHaveLength(1)
})

test('le nom d’une carte ouvre l’affaire', async () => {
  await open()
  await userEvent.click(screen.getByRole('link', { name: 'Entrepôt' }))
  expect(screen.getByText('Page de l’affaire')).toBeVisible()
})

test('ajouter dans une colonne choisit déjà l’étape', async () => {
  await open()
  await userEvent.click(screen.getByRole('button', { name: 'Ajouter une affaire : Négociation' }))
  expect(screen.getByRole('combobox', { name: 'Étape' })).toHaveTextContent('Négociation')
  expect(screen.getByLabelText('Probabilité')).toHaveValue('60')
})

test('au clavier, vers la colonne voisine : l’étape et les totaux changent dès le dépôt', async () => {
  const { writes } = await open()
  const release = holdMoves()
  await take('Stocks')
  await press('ArrowRight')
  expect(cards('Négociation')).toEqual([])
  expect(column('Négociation')).toHaveTextContent('4 000 €')
  await press('Space')
  expect(writes).toEqual([])
  expect(column('Négociation')).toHaveTextContent('Négociation00 €')
  expect(cards('Gagnée')).toContain('Stocks')
  expect(screen.getByRole('article', { name: 'Stocks' })).toHaveTextContent('100 %')
  release()
  await waitFor(() => expect(writes).toHaveLength(1))
  expect(writes[0]).toMatchObject({ request: 'POST /deals/4/move', body: { stage: 'won' } })
})

test('au clavier, vers une colonne vide', async () => {
  const { writes } = await open()
  await take('Entrepôt')
  await press('ArrowRight', 'Space')
  await waitFor(() =>
    expect(writes).toEqual([{ request: 'POST /deals/3/move', body: { stage: 'proposal', position: 0 } }]),
  )
})

test('au clavier, dans sa colonne, seule la place change', async () => {
  const { writes } = await open()
  await take('Refonte')
  await press('ArrowDown', 'Space')
  await waitFor(() => expect(writes).toEqual([{ request: 'POST /deals/1/move', body: { stage: 'new', position: 1 } }]))
})

test('Échap annule, et reposer la carte à sa place n’enregistre rien', async () => {
  const { writes } = await open()
  await take('Refonte')
  await press('ArrowRight')
  expect(cards('Qualifiée')).toContain('Refonte')
  await press('Escape')
  expect(cards('Nouvelle')).toEqual(['Refonte', 'Contrat'])
  expect(screen.getByText("Déplacement annulé. Refonte n'a pas bougé.")).toBeInTheDocument()

  await take('Refonte')
  await press('Space')
  expect(cards('Nouvelle')).toEqual(['Refonte', 'Contrat'])
  expect(writes).toEqual([])
})

test('un échec ramène la carte et l’explique', async () => {
  await open([500, { errors: { request: "Une erreur est survenue. Rien n'a été enregistré." } }])
  const release = holdMoves()
  await take('Stocks')
  await press('ArrowRight', 'Space')
  expect(cards('Négociation')).toEqual([])
  release()
  expect(await screen.findByText(/Le déplacement n'a pas été enregistré\. Une erreur est survenue/)).toBeVisible()
  await waitFor(() => expect(cards('Négociation')).toEqual(['Stocks']))
  expect(cards('Gagnée')).toEqual(['Audit'])
})

test('une affaire rouverte propose de modifier sa date', async () => {
  const reopened: Deal = { ...audit, stage: 'negotiation', probability: 60, is_overdue: true }
  const { serverReturns } = await open([200, { ...reopened, activities: [] }])
  serverReturns([...deals.slice(0, 4), { ...reopened, position: 1 }])
  await take('Audit')
  await press('ArrowLeft', 'Space')
  expect(await screen.findByText('Affaire rouverte. Sa date de conclusion reste le 05/11/2026.')).toBeVisible()
  expect(screen.getByRole('article', { name: 'Audit' })).toHaveTextContent('En retard')
  await userEvent.click(screen.getByRole('button', { name: 'Modifier la date' }))
  expect(screen.getByLabelText('Conclusion prévue')).toHaveValue('2026-11-05')
})
