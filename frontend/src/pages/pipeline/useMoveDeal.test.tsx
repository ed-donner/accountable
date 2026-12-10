import { afterEach, describe, expect, it, vi } from 'vitest'
import type { ReactNode } from 'react'
import { act, renderHook, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { toast } from 'sonner'
import { keys } from '../../api/hooks'
import type { Deal } from '../../api/types'
import { openTotals } from '../../lib/board'
import { deal, meta } from '../../test/fixtures'
import { mockApi } from '../../test/render'
import { useMoveDeal } from './useMoveDeal'

afterEach(() => vi.unstubAllGlobals())

const deals = [
  deal({ id: 1, stage: 'new', position: 0, value: 1000, probability: 10, expected_value: 100 }),
  deal({ id: 2, stage: 'proposal', position: 0, value: 2000, probability: 50, expected_value: 1000 }),
]

function setup(moveResponse: () => Response | object) {
  let resolveMove: (() => void) | undefined
  const gate = new Promise<void>((r) => (resolveMove = r))
  mockApi({
    'GET /meta': meta,
    'GET /deals': deals,
    'POST /deals/1/move': async () => {
      await gate
      return moveResponse()
    },
  })
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } })
  qc.setQueryData(keys.deals, deals)
  qc.setQueryData(keys.meta, meta)
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={qc}>{children}</QueryClientProvider>
  )
  const { result } = renderHook(() => useMoveDeal(), { wrapper })
  return { qc, result, release: () => resolveMove!() }
}

describe('moving a deal on the board (R73)', () => {
  it('updates stage, probability and totals before the server answers', async () => {
    const { qc, result, release } = setup(() => ({ id: 1 }))
    act(() => result.current.mutate({ id: 1, stage: 'negotiation', index: 0 }))
    await waitFor(() => expect(qc.getQueryData<Deal[]>(keys.deals)!.find((d) => d.id === 1)!.stage).toBe('negotiation'))
    const now = qc.getQueryData<Deal[]>(keys.deals)!
    expect(now.find((d) => d.id === 1)!.probability).toBe(75)
    expect(openTotals(now).expected).toBe(1750)
    release()
  })

  it('rolls back and says so when the save fails', async () => {
    const error = vi.spyOn(toast, 'error')
    const { qc, result, release } = setup(() => new Response(JSON.stringify({ detail: 'boom' }), { status: 500 }))
    act(() => result.current.mutate({ id: 1, stage: 'won', index: 0 }))
    await waitFor(() => expect(qc.getQueryData<Deal[]>(keys.deals)!.find((d) => d.id === 1)!.stage).toBe('won'))
    release()
    await waitFor(() =>
      expect(error).toHaveBeenCalledWith("Couldn't move the deal. Check your connection to the app and try again."),
    )
    expect(qc.getQueryData<Deal[]>(keys.deals)!.find((d) => d.id === 1)!.stage).toBe('new')
  })
})
