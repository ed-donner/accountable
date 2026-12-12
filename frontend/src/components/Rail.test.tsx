import { screen, within } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { renderAt } from '../test/render'
import { Rail } from './Rail'

describe('Rail', () => {
  test('links to the five sections and marks the current one', () => {
    renderAt(<Rail />, { path: '/contacts' })
    const nav = within(screen.getByRole('navigation', { name: 'Sections' }))
    expect(nav.getAllByRole('link').map((l) => [l.textContent, l.getAttribute('href')])).toEqual([
      ['Home', '/'],
      ['Orgs', '/organizations'],
      ['Contacts', '/contacts'],
      ['Deals', '/deals'],
      ['Pipeline', '/pipeline'],
    ])
    expect(nav.getByRole('link', { name: 'Contacts' })).toHaveAttribute('aria-current', 'page')
    expect(nav.getByRole('link', { name: 'Home' })).not.toHaveAttribute('aria-current')
  })

  test('ends with the light/dark toggle, after the section links', () => {
    renderAt(<Rail />)
    const nav = within(screen.getByRole('navigation', { name: 'Sections' }))
    const toggle = nav.getByRole('button', { name: 'Switch to dark mode' })
    const lastLink = nav.getByRole('link', { name: 'Pipeline' })
    expect(lastLink.compareDocumentPosition(toggle)).toBe(Node.DOCUMENT_POSITION_FOLLOWING)
  })
})
