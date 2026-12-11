import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { RouterProvider } from 'react-router'
import { afterEach, beforeEach, describe, expect, test, vi, type MockInstance } from 'vitest'
import { router } from './App'
import { mockApi } from './test/render'

const noContacts = { items: [], counts: { all: 0, lead: 0, qualified: 0, customer: 0 } }

let errors: MockInstance
beforeEach(() => {
  errors = vi.spyOn(console, 'error')
})
afterEach(() => {
  expect(errors).not.toHaveBeenCalled()
  vi.restoreAllMocks()
})

describe('App', () => {
  test('the rail links to each section, which shows its page', async () => {
    mockApi({
      'GET /api/organizations': [],
      'GET /api/contacts': noContacts,
      'GET /api/deals': [],
    })
    await router.navigate('/organizations')
    render(
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <RouterProvider router={router} />
      </QueryClientProvider>,
    )
    const user = userEvent.setup()
    expect(screen.getByRole('navigation', { name: 'Sections' })).toBeInTheDocument()

    expect(await screen.findByRole('heading', { level: 1, name: 'Organizations' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Orgs' })).toHaveAttribute('aria-current', 'page')

    await user.click(screen.getByRole('link', { name: 'Contacts' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Contacts' })).toBeInTheDocument()

    await user.click(screen.getByRole('link', { name: 'Deals' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Deals' })).toBeInTheDocument()

    await user.click(screen.getByRole('link', { name: 'Pipeline' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Pipeline' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Pipeline' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('link', { name: 'Home' })).toHaveAttribute('href', '/')
  })
})
