import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { RouterProvider } from 'react-router'
import { afterEach, beforeEach, describe, expect, test, vi, type MockInstance } from 'vitest'
import { router } from './App'
import { AuthProvider } from './auth/AuthProvider'
import { supabase } from './auth/supabase'
import { mockApi } from './test/render'

vi.mock('./auth/supabase', () => ({
  supabase: {
    auth: {
      onAuthStateChange: vi.fn(),
      getSession: vi.fn().mockResolvedValue({ data: { session: null } }),
      signInWithPassword: vi.fn(),
      signOut: vi.fn(),
    },
  },
  isUnreachable: () => false,
}))

const noContacts = { items: [], counts: { all: 0, lead: 0, qualified: 0, customer: 0 } }
const ada = { user: { id: 'ada-id', email: 'ada@example.com', user_metadata: { display_name: 'Ada Tester' } } }

type Listener = (event: string, session: unknown) => void
let emit: Listener
let errors: MockInstance
beforeEach(() => {
  errors = vi.spyOn(console, 'error')
  vi.mocked(supabase.auth.onAuthStateChange).mockImplementation(((listener: Listener) => {
    emit = listener
    return { data: { subscription: { unsubscribe: vi.fn() } } }
  }) as never)
})
afterEach(() => {
  expect(errors).not.toHaveBeenCalled()
  vi.restoreAllMocks()
})

async function open(path: string) {
  await router.navigate(path)
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <AuthProvider>
        <RouterProvider router={router} />
      </AuthProvider>
    </QueryClientProvider>,
  )
}

describe('App', () => {
  test('the rail links to each section, which shows its page', async () => {
    mockApi({
      'GET /api/organizations': [],
      'GET /api/contacts': noContacts,
      'GET /api/deals': [],
    })
    await open('/organizations')
    act(() => emit('INITIAL_SESSION', ada))
    const user = userEvent.setup()
    expect(screen.getByRole('navigation', { name: 'Sections' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Account menu' })).toBeInTheDocument()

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

  test('shows nothing until the stored session is read', async () => {
    await open('/deals')
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument()
    expect(screen.queryByRole('heading')).not.toBeInTheDocument()
  })

  test('signed out, an address shows only the sign-in screen, and signing in lands on that address', async () => {
    mockApi({ 'GET /api/deals': [] })
    vi.mocked(supabase.auth.signInWithPassword).mockImplementation((async () => {
      emit('SIGNED_IN', ada)
      return { error: null }
    }) as never)
    await open('/deals')
    act(() => emit('INITIAL_SESSION', null))
    expect(screen.getByRole('heading', { name: 'Sign in to Accountable' })).toBeInTheDocument()
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/deals')

    await userEvent.type(screen.getByLabelText('Email'), 'ada@example.com')
    await userEvent.type(screen.getByLabelText('Password'), 'secret')
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Deals' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/deals')
  })

  test('a session that ends sends the person back to sign in, with the reason', async () => {
    mockApi({ 'GET /api/deals': [] })
    await open('/deals')
    act(() => emit('INITIAL_SESSION', ada))
    expect(await screen.findByRole('heading', { level: 1, name: 'Deals' })).toBeInTheDocument()
    act(() => emit('SIGNED_OUT', null))
    expect(screen.getByText('Your session has ended. Sign in again.')).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/deals')
  })
})
