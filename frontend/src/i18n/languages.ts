/** The five languages, kept in the browser. index.html's inline script reads the same key first. */

export const LANGUAGES = [
  { key: 'en', name: 'English', locale: 'en-US' },
  { key: 'es', name: 'Español', locale: 'es-ES' },
  { key: 'fr', name: 'Français', locale: 'fr-FR' },
  { key: 'de', name: 'Deutsch', locale: 'de-DE' },
  { key: 'nl', name: 'Nederlands', locale: 'nl-NL' },
] as const

export type Language = (typeof LANGUAGES)[number]['key']

const STORAGE_KEY = 'accountable-language'

const isLanguage = (value: string | null): value is Language => LANGUAGES.some((language) => language.key === value)

/** The locale (`de-DE`) a language formats numbers and dates in. */
export const localeOf = (language: Language): string => LANGUAGES.find((l) => l.key === language)!.locale

/** The stored choice, or English when nothing valid is stored. */
export function readLanguage(): Language {
  const stored = localStorage.getItem(STORAGE_KEY)
  return isLanguage(stored) ? stored : 'en'
}

/** Follows the choice made in another tab of this browser. Returns a way to stop. */
export function watchLanguage(onChange: (language: Language) => void): () => void {
  const onStorage = (event: StorageEvent) => {
    if (event.key !== STORAGE_KEY) return
    const language = readLanguage()
    document.documentElement.lang = language
    onChange(language)
  }
  window.addEventListener('storage', onStorage)
  return () => window.removeEventListener('storage', onStorage)
}

/** Marks the page as being in this language and remembers the choice. */
export function applyLanguage(language: Language) {
  document.documentElement.lang = language
  localStorage.setItem(STORAGE_KEY, language)
}
