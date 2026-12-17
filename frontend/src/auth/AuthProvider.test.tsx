import { act, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { AuthProvider } from './AuthProvider'
import { supabase } from './supabase'
import { useAuth } from './useAuth'
import { render } from '../test/render'

vi.mock('./supabase', () => ({
  supabase: { auth: { onAuthStateChange: vi.fn(), signInWithPassword: vi.fn(), signOut: vi.fn() } },
  isUnreachable: (error: { unreachable?: boolean }) => Boolean(error.unreachable),
}))

type Listener = (event: string, session: unknown) => void
let emit: Listener

const dana = { user: { id: 'u1', email: 'dana@example.com', user_metadata: { display_name: 'Dana Lee' } } }

beforeEach(() => {
  vi.mocked(supabase.auth.onAuthStateChange).mockImplementation(((listener: Listener) => {
    emit = listener
    return { data: { subscription: { unsubscribe: vi.fn() } } }
  }) as never)
  vi.mocked(supabase.auth.signOut).mockImplementation((async () => emit('SIGNED_OUT', null)) as never)
})
afterEach(() => vi.resetAllMocks())

function Probe() {
  const { user, ready, notice, signIn, signOut } = useAuth()
  return (
    <>
      <p>{ready ? (user ? `In: ${user.name}` : 'Out') : 'Loading'}</p>
      {notice && <p>{notice}</p>}
      <button onClick={async () => alert(await signIn('dana@example.com', 'pw'))}>sign in</button>
      <button onClick={signOut}>sign out</button>
    </>
  )
}

const show = () =>
  render(
    <AuthProvider>
      <Probe />
    </AuthProvider>,
  )

describe('AuthProvider', () => {
  test('is not ready until the stored session has been read', () => {
    show()
    expect(screen.getByText('Loading')).toBeInTheDocument()
  })

  test('a stored session means signed in, with the display name', () => {
    show()
    act(() => emit('INITIAL_SESSION', dana))
    expect(screen.getByText('In: Dana Lee')).toBeInTheDocument()
  })

  test('no stored session means signed out, with no notice', () => {
    show()
    act(() => emit('INITIAL_SESSION', null))
    expect(screen.getByText('Out')).toBeInTheDocument()
    expect(screen.queryByText(/session has ended/)).not.toBeInTheDocument()
  })

  test('signIn calls Supabase with the email and password and returns no error', async () => {
    vi.mocked(supabase.auth.signInWithPassword).mockResolvedValue({ error: null } as never)
    const alert = vi.spyOn(window, 'alert').mockImplementation(() => {})
    show()
    await userEvent.click(screen.getByRole('button', { name: 'sign in' }))
    expect(supabase.auth.signInWithPassword).toHaveBeenCalledWith({ email: 'dana@example.com', password: 'pw' })
    expect(alert).toHaveBeenCalledWith(null)
  })

  test.each([
    [{}, 'Wrong email or password'],
    [{ unreachable: true }, "Can't reach the sign-in service. Check your connection."],
  ])('a refused sign-in %o returns its message', async (error, message) => {
    vi.mocked(supabase.auth.signInWithPassword).mockResolvedValue({ error } as never)
    const alert = vi.spyOn(window, 'alert').mockImplementation(() => {})
    show()
    await userEvent.click(screen.getByRole('button', { name: 'sign in' }))
    expect(alert).toHaveBeenCalledWith(message)
  })

  test('a session that ends on its own shows the notice', () => {
    show()
    act(() => emit('INITIAL_SESSION', dana))
    act(() => emit('SIGNED_OUT', null))
    expect(screen.getByText('Out')).toBeInTheDocument()
    expect(screen.getByText('Your session has ended. Sign in again.')).toBeInTheDocument()
  })

  test('signing out on purpose shows no notice, and a later session end does', async () => {
    show()
    act(() => emit('INITIAL_SESSION', dana))
    await userEvent.click(screen.getByRole('button', { name: 'sign out' }))
    expect(supabase.auth.signOut).toHaveBeenCalledWith({ scope: 'local' })
    expect(screen.getByText('Out')).toBeInTheDocument()
    expect(screen.queryByText(/session has ended/)).not.toBeInTheDocument()
    act(() => emit('SIGNED_IN', dana))
    act(() => emit('SIGNED_OUT', null))
    expect(screen.getByText(/session has ended/)).toBeInTheDocument()
  })

  test.each([
    ['es', 'Correo o contraseña incorrectos', 'Su sesión ha terminado. Inicie sesión de nuevo.'],
    ['de', 'E-Mail oder Passwort falsch', 'Ihre Sitzung ist abgelaufen. Melden Sie sich erneut an.'],
  ])('writes its messages in the saved language: %s', async (language, wrong, ended) => {
    localStorage.setItem('accountable-language', language)
    vi.mocked(supabase.auth.signInWithPassword).mockResolvedValue({ error: {} } as never)
    const alert = vi.spyOn(window, 'alert').mockImplementation(() => {})
    show()
    await userEvent.click(screen.getByRole('button', { name: 'sign in' }))
    expect(alert).toHaveBeenCalledWith(wrong)
    act(() => emit('INITIAL_SESSION', dana))
    act(() => emit('SIGNED_OUT', null))
    expect(screen.getByText(ended)).toBeInTheDocument()
  })
})
