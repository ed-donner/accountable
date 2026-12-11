/** Calls the backend's JSON API, throwing its `detail` message on failure. */

export class ApiError extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

export async function api<T>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  const response = await fetch(`/api${path}`, {
    method: init.method ?? 'GET',
    headers: init.body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  })
  if (!response.ok) {
    const data = await response.json().catch(() => ({}))
    throw new ApiError(
      typeof data.detail === 'string' ? data.detail : 'Something went wrong. Try again.',
      response.status,
    )
  }
  return response.status === 204 ? (undefined as T) : response.json()
}
