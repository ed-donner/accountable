import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { mockApi } from '../test/render'
import { useSearch } from './useSearch'

const results = { organizations: [], contacts: [], deals: [] }

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>
}

beforeEach(() => vi.useFakeTimers({ shouldAdvanceTime: true }))
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('useSearch', () => {
  test('asks nothing before the typing pauses, then asks once for what was typed', async () => {
    const fetch = mockApi({ 'GET /api/search?q=acme%20co': results })
    const { result, rerender } = renderHook(({ text }) => useSearch(text), {
      wrapper,
      initialProps: { text: 'ac' },
    })
    await act(() => vi.advanceTimersByTimeAsync(100))
    rerender({ text: 'acme co' })
    await act(() => vi.advanceTimersByTimeAsync(100))
    expect(fetch).not.toHaveBeenCalled()
    await act(() => vi.advanceTimersByTimeAsync(100))
    expect(fetch).toHaveBeenCalledTimes(1)
    expect(String(fetch.mock.calls[0][0])).toBe('/api/search?q=acme%20co')
    await waitFor(() => expect(result.current.data).toEqual(results))
  })

  test("never shows the last search's results under new text", async () => {
    const acme = { ...results, organizations: [{ id: 1, name: 'Acme', secondary: '' }] }
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) =>
      String(input).endsWith('q=acme') ? new Response(JSON.stringify(acme)) : new Promise<Response>(() => {}),
    )
    const { result, rerender } = renderHook(({ text }) => useSearch(text), { wrapper, initialProps: { text: 'acme' } })
    await act(() => vi.advanceTimersByTimeAsync(200))
    await waitFor(() => expect(result.current.data).toEqual(acme))
    rerender({ text: 'bob' })
    await act(() => vi.advanceTimersByTimeAsync(200))
    expect(result.current.data).toBeUndefined()
  })

  test('an empty or blank box asks nothing', async () => {
    const fetch = mockApi({})
    const { rerender } = renderHook(({ text }) => useSearch(text), { wrapper, initialProps: { text: '' } })
    await act(() => vi.advanceTimersByTimeAsync(500))
    rerender({ text: '   ' })
    await act(() => vi.advanceTimersByTimeAsync(500))
    expect(fetch).not.toHaveBeenCalled()
  })
})
