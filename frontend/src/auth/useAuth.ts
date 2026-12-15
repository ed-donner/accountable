import { createContext, useContext } from 'react'
import type { AppUser } from './user'

export type Auth = {
  /** The signed-in person, or null when signed out. */
  user: AppUser | null
  /** False until the stored session has been read. */
  ready: boolean
  /** Why the person is back at the sign-in screen, if it isn't their own doing. */
  notice: string | null
  /** Resolves to an error message to show, or null once signed in. */
  signIn: (email: string, password: string) => Promise<string | null>
  signOut: () => Promise<void>
}

export const AuthContext = createContext<Auth | null>(null)

export function useAuth(): Auth {
  const auth = useContext(AuthContext)
  if (!auth) throw new Error('useAuth needs an AuthProvider.')
  return auth
}
