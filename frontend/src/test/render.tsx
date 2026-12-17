import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render as renderPlain, type RenderResult } from '@testing-library/react'
import type { ReactElement } from 'react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { vi } from 'vitest'
import { AuthContext, type Auth } from '../auth/useAuth'
import type { AppUser } from '../auth/user'
import { I18nProvider } from '../i18n/I18nProvider'

export const ADA: AppUser = { id: 'ada-id', name: 'Ada Tester', email: 'ada@example.com' }

/** A signed-in (or, with `user: null`, signed-out) session for tests, without Supabase. */
export function TestAuth({ user = ADA, children, ...rest }: Partial<Auth> & { children: ReactElement }) {
  const auth: Auth = { user, ready: true, notice: null, signIn: async () => null, signOut: async () => {}, ...rest }
  return <AuthContext.Provider value={auth}>{children}</AuthContext.Provider>
}

/** Like Testing Library's `render`, with the app's language provider around it (English unless one is stored). */
export const render = (element: ReactElement): RenderResult => renderPlain(<I18nProvider>{element}</I18nProvider>)

type Reply = unknown | ((body: unknown) => unknown)

/** Answers `fetch` from a map of `'GET /api/deals'`-style keys; an unknown key is a 404. Returns the spy. */
export function mockApi(replies: Record<string, Reply>) {
  return vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    const key = `${init?.method ?? 'GET'} ${String(input)}`
    if (!(key in replies)) return new Response(JSON.stringify({ detail: `No mock for ${key}` }), { status: 404 })
    const reply = replies[key]
    const body = init?.body ? JSON.parse(String(init.body)) : undefined
    const data = typeof reply === 'function' ? reply(body) : reply
    return data === undefined ? new Response(null, { status: 204 }) : new Response(JSON.stringify(data))
  })
}

/** Renders `element` at `path` with React Query and a memory router; `route` is the route pattern. */
export function renderAt(element: ReactElement, { path = '/', route }: { path?: string; route?: string } = {}) {
  const router = createMemoryRouter(
    [
      { path: route ?? path, element },
      { path: '*', element: <p>Elsewhere</p> },
    ],
    {
      initialEntries: [path],
    },
  )
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <TestAuth>
      <QueryClientProvider client={client}>
        <RouterProvider router={router} />
      </QueryClientProvider>
    </TestAuth>,
  )
  return router
}
