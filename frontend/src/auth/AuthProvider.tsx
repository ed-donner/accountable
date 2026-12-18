import type { ReactNode } from 'react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { MessageKey } from '../i18n/catalogs/en'
import { useT } from '../i18n/useT'
import { isUnreachable, supabase } from './supabase'
import { AuthContext, type Auth } from './useAuth'
import { toAppUser } from './user'

type State = Pick<Auth, 'user' | 'ready'> & { notice: MessageKey | null }

/** Keeps the Supabase session in step with the app: who is signed in, and why someone was signed out. */
export function AuthProvider({ children }: { children: ReactNode }) {
  const { t } = useT()
  const [state, setState] = useState<State>({ user: null, ready: false, notice: null })
  const leaving = useRef(false)

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (session) return setState({ user: toAppUser(session.user), ready: true, notice: null })
      const ended = event === 'SIGNED_OUT' && !leaving.current
      leaving.current = false
      setState({ user: null, ready: true, notice: ended ? 'signIn.sessionEnded' : null })
    })
    return () => data.subscription.unsubscribe()
  }, [])

  const signIn = useCallback(
    async (email: string, password: string) => {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (!error) return null
      return t(isUnreachable(error) ? 'signIn.unreachable' : 'signIn.wrong')
    },
    [t],
  )

  const signOut = useCallback(async () => {
    leaving.current = true
    await supabase.auth.signOut({ scope: 'local' })
  }, [])

  const notice = state.notice && t(state.notice)
  const value = useMemo(() => ({ ...state, notice, signIn, signOut }), [state, notice, signIn, signOut])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
