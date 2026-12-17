import { describe, expect, test } from 'vitest'
import { ApiError } from '../api/client'
import { CATALOGS } from './catalogs'
import { errorText } from './errorText'
import { LANGUAGES } from './languages'
import { translate } from './translate'
import type { Translate } from './useT'

const t: Translate = (key, values) => translate(CATALOGS.en, 'en-US', key, values)

describe('errorText', () => {
  test('writes a known code from its values', () => {
    const error = new ApiError('x', 409, 'organization_has_deals', { name: 'Acme', count: 3 })
    expect(errorText(error, t)).toBe('Acme has 3 deals. Move or delete them before deleting Acme.')
  })

  test('picks the message for the record', () => {
    const error = new ApiError('x', 404, 'not_found', { record: 'deal' })
    expect(errorText(error, t)).toBe("That deal doesn't exist.")
  })

  test('names a required field in the language', () => {
    const error = new ApiError('Close date is required.', 400, 'invalid', { field: 'close_date', kind: 'required' })
    expect(errorText(error, t)).toBe('Close date is required.')
  })

  test('shows the detail for a field it has no name for', () => {
    const error = new ApiError('Odd field is required.', 400, 'invalid', { field: 'odd', kind: 'required' })
    expect(errorText(error, t)).toBe('Odd field is required.')
  })

  test('shows the detail for a code it does not know', () => {
    expect(errorText(new ApiError('A new message.', 400, 'brand_new'), t)).toBe('A new message.')
  })

  test('shows the detail when there is no code', () => {
    expect(errorText(new ApiError('Not Found', 404), t)).toBe('Not Found')
  })

  test('falls back for the generic code and for anything else', () => {
    expect(errorText(new ApiError('Something went wrong. Try again.', 502, 'generic'), t)).toBe(
      'Something went wrong. Try again.',
    )
    expect(errorText(new TypeError('Failed to fetch'), t)).toBe('Something went wrong. Try again.')
    expect(errorText('odd', t)).toBe('Something went wrong. Try again.')
  })
})

describe.each(LANGUAGES)('every code the backend sends, in $name', ({ key, locale }) => {
  const tIn: Translate = (k, values) => translate(CATALOGS[key], locale, k, values)
  const known: [string, Record<string, string | number>][] = [
    ['unauthorized', {}],
    ['unavailable', {}],
    ['no_such_path', {}],
    ['activity_one_parent', {}],
    ['organization_has_deals', { name: 'Acme', count: 1 }],
    ['invalid', { field: 'name', kind: 'required' }],
    ['invalid', { field: 'value', kind: 'other' }],
    ...['organization', 'contact', 'deal', 'activity'].map((record): [string, Record<string, string>] => [
      'not_found',
      { record },
    ]),
    ...['organization', 'contact', 'deal'].map((record): [string, Record<string, string>] => [
      'link_missing',
      { record },
    ]),
  ]

  test.each(known)('%s %j has a message', (code, values) => {
    expect(errorText(new ApiError('English detail', 400, code, values), tIn)).not.toBe('English detail')
  })
})
