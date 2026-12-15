import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { TestAuth } from '../test/render'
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
    const choices = within(menu).getAllByRole('menuitemradio')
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
})
