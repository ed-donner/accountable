import { render, screen } from '@testing-library/react'
import { expect, test } from 'vitest'
import { AddedBy } from './AddedBy'

test('shows only who added it when the same person changed it last', () => {
  render(<AddedBy addedBy="Dana Lee" changedBy="Dana Lee" />)
  expect(screen.getByText('Added by Dana Lee')).toBeInTheDocument()
})

test('adds who changed it last when that is someone else', () => {
  render(<AddedBy addedBy="Dana Lee" changedBy="Sam Roy" />)
  expect(screen.getByText('Added by Dana Lee · Last changed by Sam Roy')).toBeInTheDocument()
})
