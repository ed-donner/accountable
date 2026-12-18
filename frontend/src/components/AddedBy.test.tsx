import { screen } from '@testing-library/react'
import { expect, test } from 'vitest'
import { AddedBy } from './AddedBy'
import { render } from '../test/render'

test('shows only who added it when the same person changed it last', () => {
  render(<AddedBy addedBy="Dana Lee" changedBy={null} />)
  expect(screen.getByText('Added by Dana Lee')).toBeInTheDocument()
})

test('adds who changed it last when that is someone else', () => {
  render(<AddedBy addedBy="Dana Lee" changedBy="Sam Roy" />)
  expect(screen.getByText('Added by Dana Lee · Last changed by Sam Roy')).toBeInTheDocument()
})
