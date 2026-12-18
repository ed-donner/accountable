import { screen } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { PageHeader } from './PageHeader'
import { render } from '../test/render'

describe('PageHeader', () => {
  test('shows the title, subtitle and actions', () => {
    render(
      <PageHeader title="Deals" subtitle="12 open">
        <button type="button">New deal</button>
      </PageHeader>,
    )
    expect(screen.getByRole('heading', { name: 'Deals' })).toBeInTheDocument()
    expect(screen.getByText('12 open')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'New deal' })).toBeInTheDocument()
  })

  test('a title alone has no actions', () => {
    render(<PageHeader title="Pipeline" />)
    expect(screen.getByRole('banner')).toHaveTextContent(/^Pipeline$/)
  })
})
