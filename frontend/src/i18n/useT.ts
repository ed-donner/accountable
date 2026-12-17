import { createContext, useContext } from 'react'
import type { MessageKey } from './catalogs/en'
import type { Language } from './languages'
import type { Values } from './translate'

export type Translate = (key: MessageKey, values?: Values) => string

export type I18n = {
  language: Language
  setLanguage: (language: Language) => void
  /** The text for a key in the current language. */
  t: Translate
}

export const I18nContext = createContext<I18n | null>(null)

export function useT(): I18n {
  const i18n = useContext(I18nContext)
  if (!i18n) throw new Error('useT needs an I18nProvider.')
  return i18n
}
