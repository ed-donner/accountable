export const statuses = ['Lead', 'Qualified', 'Customer'] as const
export type ContactStatus = typeof statuses[number]

export interface Contact {
  id: number
  name: string
  organization_id: number
  organization_name: string
  status: ContactStatus
  email: string | null
  phone: string | null
  job_title: string | null
}

export function contactsForOrganization<T extends Pick<Contact, 'organization_id'>>(contacts: T[], organization: string) {
  return contacts.filter((contact) => String(contact.organization_id) === organization)
}
