import { screen } from '@testing-library/react'
import { expect, test } from 'vitest'
import { TestAuth, renderAt } from '../test/render'
import { TopBar } from './TopBar'

test('the search box is on the left and the account menu on the right', () => {
  renderAt(
    <TestAuth>
      <TopBar />
    </TestAuth>,
  )
  const search = screen.getByRole('combobox', { name: 'Search' })
  const account = screen.getByRole('button', { name: 'Account menu' })
  expect(search.compareDocumentPosition(account) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
})
