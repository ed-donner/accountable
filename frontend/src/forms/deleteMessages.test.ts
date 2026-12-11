import { describe, expect, test } from 'vitest'
import { activityMessage, contactMessage, dealMessage, organizationMessage } from './deleteMessages'

describe('delete messages', () => {
  test('organization with deals is refused', () => {
    expect(organizationMessage('Acme', 3, 4)).toEqual({
      refused: true,
      message: 'Acme has 3 deals. Move or delete them before deleting Acme.',
    })
    expect(organizationMessage('Acme', 1, 0).message).toBe('Acme has 1 deal. Move or delete them before deleting Acme.')
  })
  test('organization with no deals keeps its contacts', () => {
    expect(organizationMessage('Acme', 0, 4)).toEqual({
      message: 'Delete Acme? Its 4 contacts will be kept, with no organization.',
    })
    expect(organizationMessage('Acme', 0, 1).message).toBe(
      'Delete Acme? Its 1 contact will be kept, with no organization.',
    )
    expect(organizationMessage('Acme', 0, 0).message).toBe('Delete Acme?')
  })
  test('contact uses "their"', () => {
    expect(contactMessage('Jane Doe', 6, 2).message).toBe(
      'Delete Jane Doe? Their 6 activities will be deleted. Their 2 deals will be kept, with no main contact.',
    )
    expect(contactMessage('Jane Doe', 1, 1).message).toBe(
      'Delete Jane Doe? Their 1 activity will be deleted. Their 1 deal will be kept, with no main contact.',
    )
    expect(contactMessage('Jane Doe', 0, 0).message).toBe('Delete Jane Doe?')
  })
  test('deal', () => {
    expect(dealMessage('Acme renewal', 5).message).toBe(
      'Delete Acme renewal? Its 5 activities and its stage history will be deleted.',
    )
    expect(dealMessage('Acme renewal', 0).message).toBe('Delete Acme renewal? Its stage history will be deleted.')
  })
  test('activity', () => {
    expect(activityMessage('call').message).toBe('Delete this call?')
  })
})
