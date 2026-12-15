/** The signed-in person, as the app shows them. */

export type AppUser = { id: string; name: string; email: string }

type SupabaseUser = { id: string; email?: string; user_metadata?: Record<string, unknown> }

/** The name is `display_name` from the user's metadata, else their email. */
export function toAppUser(user: SupabaseUser): AppUser {
  const email = user.email ?? ''
  const displayName = user.user_metadata?.display_name
  return { id: user.id, name: typeof displayName === 'string' && displayName ? displayName : email, email }
}
