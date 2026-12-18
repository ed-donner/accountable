/** Light, dark or the device's setting, kept in the browser. index.html's inline script reads the same key first. */

export type Theme = 'light' | 'dark' | 'system'
export type Mode = 'light' | 'dark'

const STORAGE_KEY = 'accountable-theme'
const DARK_DEVICE = '(prefers-color-scheme: dark)'

/** The stored choice: dark or system only when chosen, otherwise light. */
export function readTheme(): Theme {
  const stored = localStorage.getItem(STORAGE_KEY)
  return stored === 'dark' || stored === 'system' ? stored : 'light'
}

/** What the page shows for a choice: System follows the device. */
export const resolveTheme = (theme: Theme): Mode =>
  theme === 'system' ? (matchMedia(DARK_DEVICE).matches ? 'dark' : 'light') : theme

function show(theme: Theme) {
  document.documentElement.dataset.theme = resolveTheme(theme)
}

/** Shows the page in this choice and remembers it. */
export function applyTheme(theme: Theme) {
  show(theme)
  localStorage.setItem(STORAGE_KEY, theme)
}

/** Re-shows the page when the device changes mode, while System is chosen. Returns a way to stop. */
export function watchSystemTheme(): () => void {
  const query = matchMedia(DARK_DEVICE)
  const onChange = () => readTheme() === 'system' && show('system')
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}
