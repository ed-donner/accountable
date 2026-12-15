import type { ReactNode } from 'react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { isUnreachable, supabase } from './supabase'
import { AuthContext, type Auth } from './useAuth'
import { toAppUser } from './user'

export const SESSION_ENDED = 'Your session has ended. Sign in again.'
export const WRONG_LOGIN = 'Wrong email or password'
export const UNREACHABLE = "Can't reach the sign-in service. Check your connection."

type State = Pick<Auth, 'user' | 'ready' | 'notice'>

/** Keeps the Supabase session in step with the app: who is signed in, and why someone was signed out. */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>({ user: null, ready: false, notice: null })
  const leaving = useRef(false)

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (session) return setState({ user: toAppUser(session.user), ready: true, notice: null })
      const ended = event === 'SIGNED_OUT' && !leaving.current
      leaving.current = false
      setState({ user: null, ready: true, notice: ended ? SESSION_ENDED : null })
    })
    return () => data.subscription.unsubscribe()
  }, [])

  const signIn = useCallback(async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (!error) return null
    return isUnreachable(error) ? UNREACHABLE : WRONG_LOGIN
  }, [])

  const signOut = useCallback(async () => {
    leaving.current = true
    await supabase.auth.signOut({ scope: 'local' })
  }, [])

  const value = useMemo(() => ({ ...state, signIn, signOut }), [state, signIn, signOut])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
