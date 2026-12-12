/** Light or dark mode, kept in the browser. index.html's inline script reads the same key before the app loads. */

export type Theme = 'light' | 'dark'

const STORAGE_KEY = 'accountable-theme'

/** The stored mode: dark only when dark was chosen. */
export const readTheme = (): Theme => (localStorage.getItem(STORAGE_KEY) === 'dark' ? 'dark' : 'light')

/** Shows the page in this mode and remembers it. */
export function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme
  localStorage.setItem(STORAGE_KEY, theme)
}
