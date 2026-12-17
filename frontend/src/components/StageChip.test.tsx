import { screen } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { StageChip } from './StageChip'
import { StatusChip } from './StatusChip'
import { render } from '../test/render'

describe('chips', () => {
  test('a stage chip shows the stage’s label', () => {
    render(<StageChip stage="negotiation" />)
    expect(screen.getByText('Negotiation')).toBeInTheDocument()
  })

  test('a status chip shows the status’s label', () => {
    render(<StatusChip status="customer" />)
    expect(screen.getByText('Customer')).toBeInTheDocument()
  })
})
