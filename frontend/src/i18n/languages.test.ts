import { afterEach, describe, expect, test } from 'vitest'
import { applyLanguage, LANGUAGES, localeOf, readLanguage } from './languages'

afterEach(() => localStorage.clear())

describe('languages', () => {
  test('are English when nothing is stored', () => {
    expect(readLanguage()).toBe('en')
  })

  test('are English when something invalid is stored', () => {
    localStorage.setItem('accountable-language', 'klingon')
    expect(readLanguage()).toBe('en')
  })

  test.each(LANGUAGES)('read back $key', ({ key }) => {
    applyLanguage(key)
    expect(readLanguage()).toBe(key)
  })

  test('applying one sets the page language and the stored value', () => {
    applyLanguage('de')
    expect(document.documentElement.lang).toBe('de')
    expect(localStorage.getItem('accountable-language')).toBe('de')
  })

  test('each has its own variety', () => {
    expect(LANGUAGES.map((language) => localeOf(language.key))).toEqual(['en-US', 'es-ES', 'fr-FR', 'de-DE', 'nl-NL'])
  })
})
