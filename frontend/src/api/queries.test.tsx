import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { mockApi } from '../test/render'
import * as Q from './queries'
import type * as T from './types'

afterEach(() => vi.restoreAllMocks())

/** A query client already holding these records, as if pages had loaded them. */
function cacheWith(...queryKeys: readonly unknown[][]) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  for (const key of queryKeys) client.setQueryData(key, {})
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  )
  const stale = () => queryKeys.filter((key) => client.getQueryState(key)?.isInvalidated)
  return { wrapper, stale }
}

const organizationIn: T.OrganizationIn = { name: 'Acme', website: '', industry: '', notes: '' }
const contactIn: T.ContactIn = {
  name: 'Ada',
  email: '',
  phone: '',
  job_title: '',
  organization_id: null,
  status: 'lead',
}
const dealIn: T.DealIn = {
  name: 'Big order',
  organization_id: 1,
  contact_id: null,
  stage: 'new',
  value: 1000,
  probability: null,
  close_date: null,
}
const activityIn: T.ActivityIn = {
  type: 'note',
  deal_id: 5,
  description: 'Called',
  happened_at: null,
  follow_up_date: null,
}

/** A hook that saves `data`, as a new record or as record `id`. */
function saverOf<D>(useSave: () => { mutateAsync: (vars: { id?: number; data: D }) => Promise<unknown> }, data: D) {
  return function useSaver() {
    const save = useSave()
    return (id?: number) => save.mutateAsync({ id, data })
  }
}

describe('queries', () => {
  test.each<[string, () => { data: unknown }, string]>([
    ['useOrganizations', () => Q.useOrganizations(), '/api/organizations'],
    ['useOrganization', () => Q.useOrganization(1), '/api/organizations/1'],
    ['useContacts', () => Q.useContacts(), '/api/contacts'],
    ['useContacts by status', () => Q.useContacts('lead'), '/api/contacts?status=lead'],
    ['useContact', () => Q.useContact(7), '/api/contacts/7'],
    ['useContactTimeline', () => Q.useContactTimeline(7), '/api/contacts/7/timeline'],
    ['useDeals', () => Q.useDeals(), '/api/deals'],
    ['useDeal', () => Q.useDeal(5), '/api/deals/5'],
    ['useDealTimeline', () => Q.useDealTimeline(5), '/api/deals/5/timeline'],
    ['useDashboard', () => Q.useDashboard(), '/api/dashboard'],
  ])('%s reads %s', async (_name, hook, path) => {
    mockApi({ [`GET ${path}`]: { from: path } })
    const { result } = renderHook(hook, { wrapper: cacheWith().wrapper })
    await waitFor(() => expect(result.current.data).toEqual({ from: path }))
  })

  test.each<[string, string, () => (id?: number) => Promise<unknown>, object]>([
    ['organization', 'organizations', saverOf(Q.useSaveOrganization, organizationIn), organizationIn],
    ['contact', 'contacts', saverOf(Q.useSaveContact, contactIn), contactIn],
    ['deal', 'deals', saverOf(Q.useSaveDeal, dealIn), dealIn],
    ['activity', 'activities', saverOf(Q.useSaveActivity, activityIn), activityIn],
  ])('saving a new %s POSTs it, and an existing one PUTs it', async (_name, kind, hook, data) => {
    const posted = vi.fn((body) => ({ id: 1, ...body }))
    const put = vi.fn((body) => ({ id: 1, ...body }))
    mockApi({ [`POST /api/${kind}`]: posted, [`PUT /api/${kind}/1`]: put })
    const { result } = renderHook(hook, { wrapper: cacheWith().wrapper })
    await result.current()
    await result.current(1)
    expect(posted).toHaveBeenCalledWith(data)
    expect(put).toHaveBeenCalledWith(data)
  })

  test('a save refreshes every query, since records link to each other', async () => {
    mockApi({ 'POST /api/deals': { id: 9 } })
    const cached = [[...Q.keys.deals], [...Q.keys.organizations, 1], [...Q.keys.dashboard]]
    const { wrapper, stale } = cacheWith(...cached)
    const { result } = renderHook(() => Q.useSaveDeal(), { wrapper })
    await result.current.mutateAsync({ data: dealIn })
    expect(stale()).toEqual(cached)
  })

  test.each([
    ['organization', () => Q.useDeleteOrganization(), 'organizations'],
    ['contact', () => Q.useDeleteContact(), 'contacts'],
    ['deal', () => Q.useDeleteDeal(), 'deals'],
    ['activity', () => Q.useDeleteActivity(), 'activities'],
  ])('deleting a %s refreshes everything but its own queries, which would 404', async (_name, hook, kind) => {
    const removed = vi.fn(() => undefined)
    mockApi({ [`DELETE /api/${kind}/3`]: removed })
    const own = [
      [kind, 3],
      [kind, 3, 'timeline'],
    ]
    const others = [[kind], [kind, 4], [...Q.keys.dashboard]]
    const { wrapper, stale } = cacheWith(...own, ...others)
    const { result } = renderHook(hook, { wrapper })
    await result.current.mutateAsync(3)
    expect(removed).toHaveBeenCalled()
    expect(stale()).toEqual(others)
  })

  test('moveDeal posts the new stage and position', async () => {
    const moved = vi.fn((body) => ({ id: 5, ...body }))
    mockApi({ 'POST /api/deals/5/move': moved })
    await Q.moveDeal(5, 'won', 2)
    expect(moved).toHaveBeenCalledWith({ stage: 'won', position: 2 })
  })
})
