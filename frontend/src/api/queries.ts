/** One TanStack Query hook per endpoint. Mutations refresh what they change. */
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { Stage, Status } from '../lib/stages'
import { api } from './client'
import type * as T from './types'

export const keys = {
  organizations: ['organizations'] as const,
  contacts: ['contacts'] as const,
  deals: ['deals'] as const,
  dashboard: ['dashboard'] as const,
}

export const useOrganizations = () =>
  useQuery({ queryKey: keys.organizations, queryFn: () => api<T.Organization[]>('/organizations') })
export const useOrganization = (id: number) =>
  useQuery({ queryKey: [...keys.organizations, id], queryFn: () => api<T.OrganizationDetail>(`/organizations/${id}`) })

export const useContacts = (status?: Status) =>
  useQuery({
    queryKey: [...keys.contacts, 'list', status ?? 'all'],
    queryFn: () => api<T.ContactList>(status ? `/contacts?status=${status}` : '/contacts'),
    placeholderData: keepPreviousData,
  })
export const useContact = (id: number) =>
  useQuery({ queryKey: [...keys.contacts, id], queryFn: () => api<T.ContactDetail>(`/contacts/${id}`) })
export const useContactTimeline = (id: number) =>
  useQuery({
    queryKey: [...keys.contacts, id, 'timeline'],
    queryFn: () => api<T.TimelineEntry[]>(`/contacts/${id}/timeline`),
  })

export const useDeals = () => useQuery({ queryKey: keys.deals, queryFn: () => api<T.Deal[]>('/deals') })
export const useDeal = (id: number) =>
  useQuery({ queryKey: [...keys.deals, id], queryFn: () => api<T.DealDetail>(`/deals/${id}`) })
export const useDealTimeline = (id: number) =>
  useQuery({
    queryKey: [...keys.deals, id, 'timeline'],
    queryFn: () => api<T.TimelineEntry[]>(`/deals/${id}/timeline`),
  })

export const useDashboard = () => useQuery({ queryKey: keys.dashboard, queryFn: () => api<T.Dashboard>('/dashboard') })

/** A mutation that refreshes every query once it succeeds: records link to each other everywhere. */
function useSave<TVars, TResult>(fn: (vars: TVars) => Promise<TResult>) {
  const client = useQueryClient()
  return useMutation({ mutationFn: fn, onSuccess: () => client.invalidateQueries() })
}

export const useSaveOrganization = () =>
  useSave(({ id, data }: { id?: number; data: T.OrganizationIn }) =>
    api<T.OrganizationDetail>(id ? `/organizations/${id}` : '/organizations', {
      method: id ? 'PUT' : 'POST',
      body: data,
    }),
  )
/** A delete that refreshes everything except the deleted record's own queries, which would now 404. */
function useDelete(kind: 'organizations' | 'contacts' | 'deals' | 'activities') {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => api<void>(`/${kind}/${id}`, { method: 'DELETE' }),
    onSuccess: (_, id) =>
      client.invalidateQueries({ predicate: (q) => !(q.queryKey[0] === kind && q.queryKey[1] === id) }),
  })
}

export const useDeleteOrganization = () => useDelete('organizations')

export const useSaveContact = () =>
  useSave(({ id, data }: { id?: number; data: T.ContactIn }) =>
    api<T.ContactDetail>(id ? `/contacts/${id}` : '/contacts', { method: id ? 'PUT' : 'POST', body: data }),
  )
export const useDeleteContact = () => useDelete('contacts')

export const useSaveDeal = () =>
  useSave(({ id, data }: { id?: number; data: T.DealIn }) =>
    api<T.DealDetail>(id ? `/deals/${id}` : '/deals', { method: id ? 'PUT' : 'POST', body: data }),
  )
export const useDeleteDeal = () => useDelete('deals')

export const moveDeal = (id: number, stage: Stage, position: number) =>
  api<T.DealDetail>(`/deals/${id}/move`, { method: 'POST', body: { stage, position } })

export const useSaveActivity = () =>
  useSave(({ id, data }: { id?: number; data: T.ActivityIn | T.ActivityUpdate }) =>
    api<T.Activity>(id ? `/activities/${id}` : '/activities', { method: id ? 'PUT' : 'POST', body: data }),
  )
export const useDeleteActivity = () => useDelete('activities')
