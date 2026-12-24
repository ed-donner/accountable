import { fireEvent, screen, within } from '@testing-library/react'
import { beforeEach, expect, test, vi } from 'vitest'
import { show } from '../test/helpers'
import type { Month } from './ChartPanel'
import { RevenueLineChart } from './RevenueLineChart'
import { WonDealsBarChart } from './WonDealsBarChart'

const months: Month[] = [
  { month: '2026-10', won_value_cents: 0, won_count: 0 },
  { month: '2026-11', won_value_cents: 1_250_000, won_count: 1 },
  { month: '2026-12', won_value_cents: 4_000_000, won_count: 2 },
]

// jsdom ne calcule aucune taille, et Recharts ne dessine rien dans un cadre vide.
beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(600)
  vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(250)
})

const rows = (table: string) =>
  within(screen.getByRole('table', { name: table }))
    .getAllByRole('row')
    .map((row) => row.textContent?.replace(/\s/g, ' '))
const drawnTexts = () => [...document.querySelectorAll('svg text')].map((text) => text.textContent?.replace(/\s/g, ' '))
const hoverMiddle = () =>
  fireEvent.mouseMove(document.querySelector('.recharts-wrapper')!, { clientX: 300, clientY: 120 })

test('le chiffre d’affaires de chaque mois est lisible par un lecteur d’écran', () => {
  show(<RevenueLineChart months={months} />)
  expect(rows("Chiffre d'affaires gagné par mois")).toEqual([
    'octobre 20260 €',
    'novembre 202612 500 €',
    'décembre 202640 000 €',
  ])
})

test('le nombre d’affaires de chaque mois est lisible par un lecteur d’écran', () => {
  show(<WonDealsBarChart months={months} />)
  expect(rows('Affaires gagnées par mois')).toEqual([
    'octobre 20260 affaire gagnée',
    'novembre 20261 affaire gagnée',
    'décembre 20262 affaires gagnées',
  ])
})

test('la courbe porte les mois et les montants, même nuls', () => {
  show(<RevenueLineChart months={months} />)
  expect(drawnTexts()).toEqual(expect.arrayContaining(['oct.', 'nov.', 'déc.', '0 €', '12 500 €', '40 000 €']))
})

test('les barres portent les mois et les nombres, même nuls', () => {
  show(<WonDealsBarChart months={months} />)
  expect(drawnTexts()).toEqual(expect.arrayContaining(['oct.', 'nov.', 'déc.', '0', '1', '2']))
})

test('sans aucune vente, l’axe des montants garde une hauteur', () => {
  show(<RevenueLineChart months={months.map((month) => ({ ...month, won_value_cents: 0 }))} />)
  expect(drawnTexts()).toContain('1 000 €')
})

test.each([
  ['montant', RevenueLineChart, /novembre 2026\s*12\s500\s€/],
  ['nombre', WonDealsBarChart, /novembre 2026\s*1 affaire gagnée/],
])('le survol d’un mois affiche son %s', async (_label, Chart, expected) => {
  show(<Chart months={months} />)
  hoverMiddle()
  await vi.waitFor(() => expect(document.querySelector('.recharts-tooltip-wrapper')).toHaveTextContent(expected))
})
