import { QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactNode } from 'react'
import { MemoryRouter } from 'react-router'
import { vi } from 'vitest'
import type { Contact, Deal, Organization } from '../api/client'
import { createQueryClient } from '../api/queries'

export const organization = (id: number, name: string, fields: Partial<Organization> = {}): Organization => ({
  id,
  name,
  website: '',
  industry: '',
  notes: '',
  contact_count: 0,
  deal_count: 0,
  open_value_cents: 0,
  ...fields,
})

export const contact = (id: number, name: string, fields: Partial<Contact> = {}): Contact => ({
  id,
  name,
  email: '',
  phone: '',
  job_title: '',
  status: 'lead',
  organization: null,
  deal_count: 0,
  activity_count: 0,
  ...fields,
})

export const deal = (id: number, stage: Deal['stage'], fields: Partial<Deal> = {}): Deal => ({
  id,
  name: `Affaire ${id}`,
  stage,
  value_cents: 0,
  probability: 10,
  close_date: null,
  position: 0,
  lost_from_stage: null,
  organization: null,
  contact: null,
  activity_count: 0,
  is_overdue: false,
  ...fields,
})

type Reply = [status: number, body?: unknown]

/** Remplace le serveur. Chaque clé est « MÉTHODE /adresse ». Renvoie la liste des écritures reçues. */
export function fakeServer(replies: Record<string, Reply>) {
  const writes: { request: string; body: unknown }[] = []
  vi.stubGlobal('fetch', async (url: string, init: RequestInit = {}) => {
    const request = `${init.method ?? 'GET'} ${url.replace('/api', '')}`
    if (init.body) writes.push({ request, body: JSON.parse(String(init.body)) })
    const reply = replies[request]
    if (!reply) throw new TypeError(`Pas de réponse prévue pour ${request}`)
    return new Response(reply[1] === undefined ? null : JSON.stringify(reply[1]), { status: reply[0] })
  })
  return writes
}

export function show(ui: ReactNode, path = '/') {
  const client = createQueryClient()
  // Un `wrapper`, pour que `rerender` garde le même contexte.
  return render(ui, {
    wrapper: ({ children }) => (
      <QueryClientProvider client={client}>
        <MemoryRouter initialEntries={[path]}>{children}</MemoryRouter>
      </QueryClientProvider>
    ),
  })
}

export async function choose(label: string, option: string) {
  await userEvent.click(screen.getByRole('combobox', { name: label }))
  await userEvent.click(await screen.findByRole('option', { name: option }))
}
