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

  test('has the five section links and no theme toggle', () => {
    renderAt(<Rail />)
    const nav = within(screen.getByRole('navigation', { name: 'Sections' }))
    expect(nav.getAllByRole('link')).toHaveLength(5)
    expect(nav.queryByRole('button')).not.toBeInTheDocument()
  })
})
