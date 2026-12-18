import { screen } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { ProbabilityRing } from './ProbabilityRing'
import { render } from '../test/render'

describe('ProbabilityRing', () => {
  test('shows the percentage and fills the ring to it', () => {
    render(<ProbabilityRing percent={75} color="var(--stage-negotiation)" />)
    const ring = screen.getByRole('img', { name: '75% probability' })
    expect(ring).toHaveTextContent('75%')
    expect(ring.querySelectorAll('circle')).toHaveLength(2)
  })

  test('an empty ring has no fill', () => {
    render(<ProbabilityRing percent={0} color="var(--stage-negotiation)" />)
    expect(screen.getByRole('img', { name: '0% probability' }).querySelectorAll('circle')).toHaveLength(1)
  })
})
