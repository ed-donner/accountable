import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, test, vi } from 'vitest'
import { TestAuth, render } from '../test/render'
import { SignIn } from './SignIn'

const show = (signIn = vi.fn().mockResolvedValue(null), notice: string | null = null) =>
  render(
    <TestAuth user={null} signIn={signIn} notice={notice}>
      <SignIn />
    </TestAuth>,
  )

describe('SignIn', () => {
  test('shows the logo, the heading, both fields and the button', () => {
    show()
    expect(screen.getByRole('heading', { name: 'Sign in to Accountable' })).toBeInTheDocument()
    expect(screen.getByLabelText('Email')).toBeRequired()
    expect(screen.getByLabelText('Password')).toBeRequired()
    expect(screen.getByRole('button', { name: 'Sign in' })).toBeEnabled()
  })

  test('sends the email and password', async () => {
    const signIn = vi.fn().mockResolvedValue(null)
    show(signIn)
    await userEvent.type(screen.getByLabelText('Email'), 'dana@example.com')
    await userEvent.type(screen.getByLabelText('Password'), 'secret')
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }))
    expect(signIn).toHaveBeenCalledWith('dana@example.com', 'secret')
  })

  test('does not submit with empty fields', async () => {
    const signIn = vi.fn()
    show(signIn)
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }))
    expect(signIn).not.toHaveBeenCalled()
  })

  test('the button is disabled while it signs in', async () => {
    let finish: (error: string | null) => void = () => {}
    show(vi.fn(() => new Promise<string | null>((resolve) => (finish = resolve))))
    await userEvent.type(screen.getByLabelText('Email'), 'dana@example.com')
    await userEvent.type(screen.getByLabelText('Password'), 'secret')
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }))
    expect(screen.getByRole('button', { name: 'Sign in' })).toBeDisabled()
    finish(null)
    expect(await screen.findByRole('button', { name: 'Sign in' })).toBeEnabled()
  })

  test.each(['Wrong email or password', "Can't reach the sign-in service. Check your connection."])(
    'shows the error: %s',
    async (message) => {
      show(vi.fn().mockResolvedValue(message))
      await userEvent.type(screen.getByLabelText('Email'), 'dana@example.com')
      await userEvent.type(screen.getByLabelText('Password'), 'bad')
      await userEvent.click(screen.getByRole('button', { name: 'Sign in' }))
      expect(await screen.findByRole('alert')).toHaveTextContent(message)
    },
  )

  test('shows why the person is back here', () => {
    show(undefined, 'Your session has ended. Sign in again.')
    expect(screen.getByText('Your session has ended. Sign in again.')).toBeInTheDocument()
  })

  test.each([
    ['es', 'Inicie sesión en Accountable', 'Contraseña'],
    ['fr', 'Connectez-vous à Accountable', 'Mot de passe'],
    ['de', 'Bei Accountable anmelden', 'Passwort'],
    ['nl', 'Log in bij Accountable', 'Wachtwoord'],
  ])('follows the saved language: %s', (language, heading, password) => {
    localStorage.setItem('accountable-language', language)
    show(undefined, 'Your session has ended. Sign in again.')
    expect(screen.getByRole('heading', { name: heading })).toBeInTheDocument()
    expect(screen.getByLabelText(password)).toBeRequired()
  })
})
