import { render as renderPlain, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { CATALOGS } from '../i18n/catalogs'
import { en } from '../i18n/catalogs/en'
import { I18nProvider } from '../i18n/I18nProvider'
import { TestAuth, render } from '../test/render'
import { UserMenu } from './UserMenu'

beforeEach(() => {
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }))
})
afterEach(() => {
  vi.unstubAllGlobals()
  localStorage.clear()
  document.documentElement.removeAttribute('data-theme')
})

const dana = { id: 'u1', name: 'Dana Lee', email: 'dana@example.com' }

function show(signOut = vi.fn().mockResolvedValue(undefined)) {
  render(
    <TestAuth user={dana} signOut={signOut}>
      <UserMenu />
    </TestAuth>,
  )
  return { user: userEvent.setup(), signOut, button: screen.getByRole('button', { name: 'Account menu' }) }
}

describe('UserMenu', () => {
  test('the button is named Account menu and shows the initials', () => {
    const { button } = show()
    expect(button).toHaveTextContent('DL')
  })

  test('opens to the name and email, three theme choices with the current one marked, and Sign out', async () => {
    const { user, button } = show()
    await user.click(button)
    const menu = await screen.findByRole('menu')
    expect(within(menu).getByText('Dana Lee')).toBeInTheDocument()
    expect(within(menu).getByText('dana@example.com')).toBeInTheDocument()
    const choices = within(within(menu).getByRole('group', { name: 'Theme' })).getAllByRole('menuitemradio')
    expect(choices.map((c) => c.textContent?.trim())).toEqual(['Light', 'Dark', 'System'])
    expect(choices.map((c) => c.getAttribute('aria-checked'))).toEqual(['true', 'false', 'false'])
    expect(within(menu).getByRole('menuitem', { name: 'Sign out' })).toBeInTheDocument()
  })

  test('choosing a theme applies it, marks it, keeps the menu open and stores it', async () => {
    const { user, button } = show()
    await user.click(button)
    await user.click(await screen.findByRole('menuitemradio', { name: 'Dark' }))
    expect(document.documentElement).toHaveAttribute('data-theme', 'dark')
    expect(localStorage.getItem('accountable-theme')).toBe('dark')
    expect(screen.getByRole('menu')).toBeInTheDocument()
    expect(screen.getByRole('menuitemradio', { name: 'Dark' })).toHaveAttribute('aria-checked', 'true')
    expect(screen.getByRole('menuitemradio', { name: 'Light' })).toHaveAttribute('aria-checked', 'false')

    await user.click(screen.getByRole('menuitemradio', { name: 'System' }))
    expect(localStorage.getItem('accountable-theme')).toBe('system')
    expect(document.documentElement).toHaveAttribute('data-theme', 'light')
  })

  test('starts with the stored choice marked', async () => {
    localStorage.setItem('accountable-theme', 'system')
    const { user, button } = show()
    await user.click(button)
    expect(await screen.findByRole('menuitemradio', { name: 'System' })).toHaveAttribute('aria-checked', 'true')
  })

  test('Sign out signs out', async () => {
    const { user, button, signOut } = show()
    await user.click(button)
    await user.click(await screen.findByRole('menuitem', { name: 'Sign out' }))
    expect(signOut).toHaveBeenCalled()
  })

  test('Enter opens it, and Escape closes it and puts focus back on the button', async () => {
    const { user, button } = show()
    button.focus()
    await user.keyboard('{Enter}')
    expect(await screen.findByRole('menu')).toBeInTheDocument()
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
    expect(button).toHaveFocus()
  })

  describe('language', () => {
    const spanish = { ...en, 'menu.theme': 'Tema', 'menu.language': 'Idioma', 'menu.signOut': 'Cerrar sesión' }
    const catalogs = { ...CATALOGS, es: spanish }

    function showWithSpanish() {
      renderPlain(
        <I18nProvider catalogs={catalogs}>
          <TestAuth user={dana}>
            <UserMenu />
          </TestAuth>
        </I18nProvider>,
      )
      return userEvent.setup()
    }

    const languages = () =>
      within(screen.getByRole('group', { name: /Language|Idioma|Taal/ })).getAllByRole('menuitemradio')

    test('lists the five languages by their own names, with English marked', async () => {
      const { user, button } = show()
      await user.click(button)
      await screen.findByRole('menu')
      expect(languages().map((c) => c.textContent?.trim())).toEqual([
        'English',
        'Español',
        'Français',
        'Deutsch',
        'Nederlands',
      ])
      expect(languages().map((c) => c.getAttribute('aria-checked'))).toEqual([
        'true',
        'false',
        'false',
        'false',
        'false',
      ])
    })

    test('starts with the stored language marked', async () => {
      localStorage.setItem('accountable-language', 'nl')
      const user = userEvent.setup()
      render(
        <TestAuth user={dana}>
          <UserMenu />
        </TestAuth>,
      )
      await user.click(screen.getByRole('button', { name: 'Accountmenu' }))
      await screen.findByRole('menu')
      expect(languages().map((c) => c.getAttribute('aria-checked'))).toEqual([
        'false',
        'false',
        'false',
        'false',
        'true',
      ])
    })

    test('choosing one switches the menu’s own text, keeps the menu open and stores the choice', async () => {
      const user = showWithSpanish()
      await user.click(screen.getByRole('button', { name: 'Account menu' }))
      await user.click(await screen.findByRole('menuitemradio', { name: 'Español' }))
      expect(screen.getByRole('menu')).toBeInTheDocument()
      expect(screen.getByRole('menuitem', { name: 'Cerrar sesión' })).toBeInTheDocument()
      expect(screen.getByRole('group', { name: 'Tema' })).toBeInTheDocument()
      expect(screen.getByRole('menuitemradio', { name: 'Español' })).toHaveAttribute('aria-checked', 'true')
      expect(localStorage.getItem('accountable-language')).toBe('es')
      expect(document.documentElement.lang).toBe('es')
    })

    test('choosing English puts the text back', async () => {
      const user = showWithSpanish()
      await user.click(screen.getByRole('button', { name: 'Account menu' }))
      await user.click(await screen.findByRole('menuitemradio', { name: 'Español' }))
      await user.click(screen.getByRole('menuitemradio', { name: 'English' }))
      expect(screen.getByRole('menuitem', { name: 'Sign out' })).toBeInTheDocument()
      expect(localStorage.getItem('accountable-language')).toBe('en')
    })
  })
})
