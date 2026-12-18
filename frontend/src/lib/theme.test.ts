import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { applyTheme, readTheme, resolveTheme, watchSystemTheme } from './theme'

type Listener = () => void
let dark: boolean
let listeners: Listener[]

beforeEach(() => {
  dark = false
  listeners = []
  vi.stubGlobal('matchMedia', () => ({
    get matches() {
      return dark
    },
    addEventListener: (_: string, listener: Listener) => listeners.push(listener),
    removeEventListener: (_: string, listener: Listener) => (listeners = listeners.filter((l) => l !== listener)),
  }))
})
afterEach(() => {
  vi.unstubAllGlobals()
  localStorage.clear()
  document.documentElement.removeAttribute('data-theme')
})

const page = () => document.documentElement.getAttribute('data-theme')

describe('theme', () => {
  test('is light when nothing is stored', () => {
    expect(readTheme()).toBe('light')
  })

  test('reads dark and system, and treats any other stored value as light', () => {
    localStorage.setItem('accountable-theme', 'dark')
    expect(readTheme()).toBe('dark')
    localStorage.setItem('accountable-theme', 'system')
    expect(readTheme()).toBe('system')
    localStorage.setItem('accountable-theme', 'purple')
    expect(readTheme()).toBe('light')
  })

  test('applying each choice shows it on the page and stores it', () => {
    applyTheme('dark')
    expect(page()).toBe('dark')
    expect(localStorage.getItem('accountable-theme')).toBe('dark')
    applyTheme('light')
    expect(page()).toBe('light')
    expect(localStorage.getItem('accountable-theme')).toBe('light')
    applyTheme('system')
    expect(localStorage.getItem('accountable-theme')).toBe('system')
  })

  test('system resolves from the device', () => {
    expect(resolveTheme('system')).toBe('light')
    dark = true
    expect(resolveTheme('system')).toBe('dark')
    expect(resolveTheme('light')).toBe('light')
  })

  test('system changes the page when the device changes, and stops when another choice is made', () => {
    applyTheme('system')
    const stop = watchSystemTheme()
    dark = true
    listeners.forEach((l) => l())
    expect(page()).toBe('dark')
    dark = false
    listeners.forEach((l) => l())
    expect(page()).toBe('light')

    applyTheme('dark')
    dark = false
    listeners.forEach((l) => l())
    expect(page()).toBe('dark')

    stop()
    expect(listeners).toHaveLength(0)
  })
})
