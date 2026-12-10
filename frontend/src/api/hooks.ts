import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { api, ApiError } from './client'
import type {
  Activity,
  Contact,
  DashboardData,
  ContactDetail,
  Deal,
  Meta,
  Organization,
  OrganizationDetail,
  StatusCounts,
} from './types'

export const keys = {
  meta: ['meta'] as const,
  organizations: ['organizations'] as const,
  organization: (id: number) => ['organizations', id] as const,
  contacts: ['contacts'] as const,
  contact: (id: number) => ['contacts', id] as const,
  statusCounts: ['contacts', 'status-counts'] as const,
  deals: ['deals'] as const,
  deal: (id: number) => ['deals', id] as const,
  timeline: (kind: 'contacts' | 'deals' | 'organizations', id: number) => ['timeline', kind, id] as const,
  dashboard: ['dashboard'] as const,
}

export const useDashboard = () =>
  useQuery({ queryKey: keys.dashboard, queryFn: () => api.get<DashboardData>('/dashboard') })
export const useMeta = () =>
  useQuery({ queryKey: keys.meta, queryFn: () => api.get<Meta>('/meta'), staleTime: Infinity })
export const useOrganizations = () =>
  useQuery({ queryKey: keys.organizations, queryFn: () => api.get<Organization[]>('/organizations') })
export const useOrganization = (id: number) =>
  useQuery({ queryKey: keys.organization(id), queryFn: () => api.get<OrganizationDetail>(`/organizations/${id}`) })
export const useContacts = () => useQuery({ queryKey: keys.contacts, queryFn: () => api.get<Contact[]>('/contacts') })
export const useContact = (id: number) =>
  useQuery({ queryKey: keys.contact(id), queryFn: () => api.get<ContactDetail>(`/contacts/${id}`) })
export const useStatusCounts = () =>
  useQuery({ queryKey: keys.statusCounts, queryFn: () => api.get<StatusCounts>('/contacts/status-counts') })
export const useDeals = () => useQuery({ queryKey: keys.deals, queryFn: () => api.get<Deal[]>('/deals') })
export const useDeal = (id: number) =>
  useQuery({ queryKey: keys.deal(id), queryFn: () => api.get<Deal>(`/deals/${id}`) })
export const useTimeline = (kind: 'contacts' | 'deals' | 'organizations', id: number) =>
  useQuery({ queryKey: keys.timeline(kind, id), queryFn: () => api.get<Activity[]>(`/${kind}/${id}/timeline`) })

/** Mark a follow-up done or not done (R54), from a timeline or the dashboard. */
export function useSetDone() {
  return useChange(
    ({ id, done }: { id: number; done: boolean }) => api.patch<Activity>(`/activities/${id}/done`, { done }),
    { what: 'follow-up' },
  )
}

/**
 * A change to any record can show up on many screens (lists, detail pages, timelines,
 * the dashboard), so after every change all cached data is marked stale and the screens
 * on show refetch (R67). With a few hundred records this is cheap and never out of step.
 */
export function useInvalidateAll() {
  const qc = useQueryClient()
  return () => qc.invalidateQueries()
}

export function errorMessage(what: string, err: unknown): string {
  if (err instanceof ApiError && err.status === 404) return `That ${what} no longer exists. Refresh the page.`
  return `Couldn't save the ${what}. Check your connection to the app and try again.`
}

/** A save or delete with a toast for success and failure, refreshing everything afterwards. */
export function useChange<TVars, TResult = unknown>(
  fn: (vars: TVars) => Promise<TResult>,
  opts: { success?: string; what: string },
) {
  const invalidate = useInvalidateAll()
  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      if (opts.success) toast.success(opts.success)
    },
    onError: (err) => {
      if (!(err instanceof ApiError && err.status === 422)) toast.error(errorMessage(opts.what, err))
    },
    onSettled: () => invalidate(),
  })
}
