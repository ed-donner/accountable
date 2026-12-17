import { describe, expect, test } from 'vitest'
import { CATALOGS } from '../i18n/catalogs'
import { LANGUAGES } from '../i18n/languages'
import { translate } from '../i18n/translate'
import type { Translate } from '../i18n/useT'
import { activityMessage, contactMessage, dealMessage, organizationMessage } from './deleteMessages'

const t: Translate = (key, values) => translate(CATALOGS.en, 'en-US', key, values)

describe('delete messages', () => {
  test('organization with deals is refused', () => {
    expect(organizationMessage(t, 'Acme', 3, 4)).toEqual({
      refused: true,
      message: 'Acme has 3 deals. Move or delete them before deleting Acme.',
    })
    expect(organizationMessage(t, 'Acme', 1, 0).message).toBe(
      'Acme has 1 deal. Move or delete them before deleting Acme.',
    )
  })
  test('organization with no deals keeps its contacts', () => {
    expect(organizationMessage(t, 'Acme', 0, 4)).toEqual({
      message: 'Delete Acme? Its 4 contacts will be kept, with no organization.',
    })
    expect(organizationMessage(t, 'Acme', 0, 1).message).toBe(
      'Delete Acme? Its 1 contact will be kept, with no organization.',
    )
    expect(organizationMessage(t, 'Acme', 0, 0).message).toBe('Delete Acme?')
  })
  test('contact uses "their"', () => {
    expect(contactMessage(t, 'Jane Doe', 6, 2).message).toBe(
      'Delete Jane Doe? Their 6 activities will be deleted. Their 2 deals will be kept, with no main contact.',
    )
    expect(contactMessage(t, 'Jane Doe', 1, 1).message).toBe(
      'Delete Jane Doe? Their 1 activity will be deleted. Their 1 deal will be kept, with no main contact.',
    )
    expect(contactMessage(t, 'Jane Doe', 0, 0).message).toBe('Delete Jane Doe?')
  })
  test('deal', () => {
    expect(dealMessage(t, 'Acme renewal', 5).message).toBe(
      'Delete Acme renewal? Its 5 activities and its stage history will be deleted.',
    )
    expect(dealMessage(t, 'Acme renewal', 0).message).toBe('Delete Acme renewal? Its stage history will be deleted.')
  })
  test('activity', () => {
    expect(activityMessage(t, 'call').message).toBe('Delete this call?')
  })
})

describe.each(LANGUAGES)('delete messages in $name', ({ key, locale }) => {
  const tIn: Translate = (k, values) => translate(CATALOGS[key], locale, k, values)
  const rules = new Intl.PluralRules(locale)

  test.each([0, 1, 2, 5])('name the record and give the count %i', (count) => {
    const messages = [
      organizationMessage(tIn, 'Acme', 0, count).message,
      contactMessage(tIn, 'Acme', count, count).message,
      dealMessage(tIn, 'Acme', count).message,
    ]
    for (const message of messages) {
      expect(message).toContain('Acme')
      if (count > 0) expect(message).toContain(String(count))
    }
  })

  test('refusing an organization with deals names it and gives the count', () => {
    const { message, refused } = organizationMessage(tIn, 'Acme', 3, 0)
    expect(refused).toBe(true)
    expect(message).toContain('Acme')
    expect(message).toContain('3')
  })

  test('the one and many forms follow the language', () => {
    const [one, many] = [1, 2].map((count) => dealMessage(tIn, 'Acme', count).message)
    expect(rules.select(1)).not.toBe(rules.select(2))
    expect(one.replace('1', '2')).not.toBe(many)
  })
})
