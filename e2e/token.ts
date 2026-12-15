import { createHmac } from 'node:crypto'

/** A placeholder, not a secret: the backend accepts it only on a SQLite database. */
export const TEST_KEY = 'e2e-placeholder-signing-key-for-sqlite-only'

export const ADA = { id: 'ada-id', name: 'Ada Tester', email: 'ada@example.com' }
export const SAM = { id: 'sam-id', name: 'Sam Roy', email: 'sam@example.com' }

type Person = typeof ADA

const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url')

/** A token like Supabase's, signed (HS256) with the tests' key. `expiresIn` is in seconds. */
export function signToken(person: Person = ADA, expiresIn = 24 * 3600): string {
  const claims = {
    sub: person.id,
    email: person.email,
    aud: 'authenticated',
    exp: Math.floor(Date.now() / 1000) + expiresIn,
    user_metadata: { display_name: person.name },
  }
  const body = `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode(claims)}`
  return `${body}.${createHmac('sha256', TEST_KEY).update(body).digest('base64url')}`
}

/** The headers that sign an API call in as `person`. */
export function authHeaders(person: Person = ADA, expiresIn?: number) {
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone
  return { Authorization: `Bearer ${signToken(person, expiresIn)}`, 'X-Timezone': timeZone }
}

/** The key supabase-js stores its session under, for SUPABASE_URL=http://localhost:54321. */
export const SESSION_KEY = 'sb-localhost-auth-token'

/** The session supabase-js keeps in the browser. `expiresIn` is the session's, `tokenExpiresIn` the token's. */
export function sessionFor(person: Person = ADA, expiresIn = 24 * 3600, tokenExpiresIn = expiresIn) {
  return {
    access_token: signToken(person, tokenExpiresIn),
    refresh_token: 'e2e-refresh-token',
    token_type: 'bearer',
    expires_in: expiresIn,
    expires_at: Math.floor(Date.now() / 1000) + expiresIn,
    user: {
      id: person.id,
      aud: 'authenticated',
      role: 'authenticated',
      email: person.email,
      user_metadata: { display_name: person.name },
    },
  }
}

/** Browser storage that holds a session, so a context starts signed in. */
export function signedInState(session: object = sessionFor(), origin = 'http://localhost:5174') {
  const origins = [{ origin, localStorage: [{ name: SESSION_KEY, value: JSON.stringify(session) }] }]
  return { cookies: [], origins }
}

export const signedOutState = { cookies: [], origins: [] }
