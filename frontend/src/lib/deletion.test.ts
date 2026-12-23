import { expect, test } from 'vitest'
import { contactDeletion, dealDeletion, organizationDeletion } from './deletion'

const UNRELATED = "Aucun autre enregistrement n'est concerné."

test.each([
  [3, 2, 'Ses 3 contacts et 2 affaires seront conservés, sans organisation.'],
  [3, 1, 'Ses 3 contacts et son affaire seront conservés, sans organisation.'],
  [1, 2, 'Son contact et ses 2 affaires seront conservés, sans organisation.'],
  [1, 1, 'Son contact et son affaire seront conservés, sans organisation.'],
  [2, 0, 'Ses 2 contacts seront conservés, sans organisation.'],
  [1, 0, 'Son contact sera conservé, sans organisation.'],
  [0, 2, 'Ses 2 affaires seront conservées, sans organisation.'],
  [0, 1, 'Son affaire sera conservée, sans organisation.'],
  [0, 0, UNRELATED],
])('organisation : %i contacts, %i affaires', (contact_count, deal_count, expected) => {
  expect(organizationDeletion({ contact_count, deal_count })).toBe(expected)
})

test.each([
  [2, 4, 'Ses 2 affaires seront conservées, sans contact principal. Ses 4 activités seront supprimées.'],
  [1, 1, 'Son affaire sera conservée, sans contact principal. Son activité sera supprimée.'],
  [0, 4, 'Ses 4 activités seront supprimées.'],
  [2, 0, 'Ses 2 affaires seront conservées, sans contact principal.'],
  [0, 0, UNRELATED],
])('contact : %i affaires, %i activités', (deal_count, activity_count, expected) => {
  expect(contactDeletion({ deal_count, activity_count })).toBe(expected)
})

test.each([
  [5, 'Ses 5 activités seront supprimées.'],
  [1, 'Son activité sera supprimée.'],
  [0, UNRELATED],
])('affaire : %i activités', (activity_count, expected) => {
  expect(dealDeletion({ activity_count })).toBe(expected)
})
