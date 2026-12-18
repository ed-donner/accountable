/** Calls the backend's JSON API, signed in, throwing its `detail` message on failure. */
import { supabase } from '../auth/supabase'

export class ApiError extends Error {
  status: number
  /** What went wrong, for writing the message in the chosen language. `generic` when the reply had no message. */
  code?: string
  values: Record<string, string | number>
  constructor(message: string, status: number, code?: string, values: Record<string, string | number> = {}) {
    super(message)
    this.status = status
    this.code = code
    this.values = values
  }
}

async function headers(hasBody: boolean): Promise<Record<string, string>> {
  const { data } = await supabase.auth.getSession()
  return {
    'X-Timezone': Intl.DateTimeFormat().resolvedOptions().timeZone,
    ...(data.session && { Authorization: `Bearer ${data.session.access_token}` }),
    ...(hasBody && { 'Content-Type': 'application/json' }),
  }
}

export async function api<T>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  const hasBody = init.body !== undefined
  const response = await fetch(`/api${path}`, {
    method: init.method ?? 'GET',
    headers: await headers(hasBody),
    body: hasBody ? JSON.stringify(init.body) : undefined,
  })
  if (response.status === 401) await supabase.auth.signOut({ scope: 'local' })
  if (!response.ok) {
    const data = await response.json().catch(() => ({}))
    if (typeof data.detail !== 'string')
      throw new ApiError('Something went wrong. Try again.', response.status, 'generic')
    throw new ApiError(data.detail, response.status, data.code, data.values)
  }
  return response.status === 204 ? (undefined as T) : response.json()
}
