import { afterEach, describe, expect, test } from 'vitest'
import { applyTheme, readTheme } from './theme'

afterEach(() => {
  localStorage.clear()
  document.documentElement.removeAttribute('data-theme')
})

describe('theme', () => {
  test('is light when nothing is stored', () => {
    expect(readTheme()).toBe('light')
  })

  test('is dark when dark is stored, and light for anything else', () => {
    localStorage.setItem('accountable-theme', 'dark')
    expect(readTheme()).toBe('dark')
    localStorage.setItem('accountable-theme', 'purple')
    expect(readTheme()).toBe('light')
  })

  test('applying a theme sets it on the page and stores it', () => {
    applyTheme('dark')
    expect(document.documentElement).toHaveAttribute('data-theme', 'dark')
    expect(localStorage.getItem('accountable-theme')).toBe('dark')
    applyTheme('light')
    expect(document.documentElement).toHaveAttribute('data-theme', 'light')
    expect(localStorage.getItem('accountable-theme')).toBe('light')
  })
})
