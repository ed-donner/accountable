import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { deal } from '../../test/fixtures'
import { Card } from './Card'

describe('board card (R71)', () => {
  it('shows name, organization, value with USD, probability, close date and initials', () => {
    render(
      <Card
        deal={deal({
          id: 1,
          name: 'Scanners',
          organization_name: 'Northwind',
          value: 48500,
          probability: 75,
          close_date: '2099-03-12',
          contact_name: 'Priya Shah',
        })}
      />,
    )
    for (const text of ['Scanners', 'Northwind', '$48,500 USD', '75%', '12 Mar 2099', 'PS'])
      expect(screen.getByText(text)).toBeInTheDocument()
  })
  it('marks a late deal with the days late', () => {
    render(<Card deal={deal({ id: 1, close_date: '2020-01-01', is_late: true })} />)
    expect(screen.getByText(/^Late · \d+ days$/)).toBeInTheDocument()
  })
})
