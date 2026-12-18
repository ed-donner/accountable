import { describe, expect, test } from 'vitest'
import { LANGUAGES } from './languages'
import { translate, type Catalog } from './translate'

const catalog: Catalog = {
  hello: 'Hello {name}, you have {count}',
  deals: { one: '{count} deal', other: '{count} deals' },
}

describe('translate', () => {
  test('fills values', () => {
    expect(translate(catalog, 'en-US', 'hello', { name: 'Ada', count: 3 })).toBe('Hello Ada, you have 3')
  })

  test('leaves a missing value visible', () => {
    expect(translate(catalog, 'en-US', 'hello', { count: 3 })).toBe('Hello {name}, you have 3')
  })

  test.each(LANGUAGES.map((language) => language.locale))('picks the form Intl chooses in %s', (locale) => {
    const rules = new Intl.PluralRules(locale)
    for (const count of [0, 1, 2, 5]) {
      const expected = rules.select(count) === 'one' ? `${count} deal` : `${count} deals`
      expect(translate(catalog, locale, 'deals', { count })).toBe(expected)
    }
  })
})
