import { makeFormat, type Format } from '../lib/format'
import { localeOf, type Language } from './languages'
import { useT } from './useT'

const cache = new Map<Language, Format>()

/** The formatters for a language, built once. */
function formatFor(language: Language): Format {
  if (!cache.has(language)) cache.set(language, makeFormat(localeOf(language)))
  return cache.get(language)!
}

/** The money, number and date formatters for the current language. */
export const useFormat = (): Format => formatFor(useT().language)
