import type { Contact, Deal, Meta, Organization } from '../api/types'

export const meta: Meta = {
  stages: [
    { id: 'new', label: 'New', probability: 10, open: true, order: 0 },
    { id: 'qualified', label: 'Qualified', probability: 25, open: true, order: 1 },
    { id: 'proposal', label: 'Proposal', probability: 50, open: true, order: 2 },
    { id: 'negotiation', label: 'Negotiation', probability: 75, open: true, order: 3 },
    { id: 'won', label: 'Won', probability: 100, open: false, order: 4 },
    { id: 'lost', label: 'Lost', probability: 0, open: false, order: 5 },
  ],
  statuses: [
    { id: 'lead', label: 'Lead' },
    { id: 'qualified', label: 'Qualified' },
    { id: 'customer', label: 'Customer' },
  ],
  activity_types: [
    { id: 'note', label: 'Note' },
    { id: 'call', label: 'Call' },
    { id: 'email', label: 'Email' },
  ],
}

const stamp = '2026-01-01T09:00:00'
export const org = (id: number, name: string): Organization => ({
  id,
  name,
  website: null,
  industry: null,
  notes: null,
  created_at: stamp,
  updated_at: stamp,
})
export const contact = (
  id: number,
  name: string,
  organization_id: number | null,
  organization_name: string | null = null,
): Contact => ({
  id,
  name,
  email: null,
  phone: null,
  job_title: null,
  organization_id,
  organization_name,
  status: 'lead',
  created_at: stamp,
  updated_at: stamp,
})
export const deal = (over: Partial<Deal> & { id: number }): Deal => ({
  name: `Deal ${over.id}`,
  organization_id: null,
  organization_name: null,
  contact_id: null,
  contact_name: null,
  stage: 'new',
  value: 1000,
  probability: 10,
  expected_value: 100,
  close_date: '2026-07-01',
  position: 0,
  is_late: false,
  created_at: stamp,
  updated_at: stamp,
  ...over,
})
