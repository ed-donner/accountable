import { useCallback, useEffect, useState } from 'react'

export class ApiError extends Error {
  constructor(message: string, public readonly fields: Record<string, string> = {}) {
    super(message)
  }
}

export async function request<T>(path: string, method = 'GET', body?: object, signal?: AbortSignal): Promise<T> {
  let response: Response
  try {
    response = await fetch('/api' + path, {
      method, signal, body: body === undefined ? undefined : JSON.stringify(body),
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    })
  } catch (error) {
    if (signal?.aborted) throw error
    throw new ApiError('Could not reach Accountable. Check that the local app is running and try again.')
  }
  if (!response.ok) {
    const { detail } = await response.json().catch(() => ({}))
    const fallback = 'The request could not be completed. Try again.'
    if (Array.isArray(detail)) {
      const fields = Object.fromEntries(detail.map(({ loc, msg, type }) => [
        loc[1], type === 'missing' || type === 'string_too_short'
          ? 'This field is required.' : String(msg).replace(/^Value error, /, ''),
      ]))
      throw new ApiError('Check the highlighted fields and try again.', fields)
    }
    if (typeof detail === 'string') throw new ApiError(detail)
    throw new ApiError(detail?.message ?? fallback, detail?.fields ?? {})
  }
  return response.status === 204 ? undefined as T : response.json()
}

export function useResource<T>(path: string) {
  const [version, setVersion] = useState(0)
  const [state, setState] = useState<{ path: string; loading?: boolean; data?: T; error?: string }>({ path, loading: true })
  const reload = useCallback(() => {
    setState((previous) => ({ ...previous, loading: true }))
    setVersion((current) => current + 1)
  }, [])
  const replace = useCallback((data: T) => setState({ path, data }), [path])

  useEffect(() => {
    const controller = new AbortController()
    setState((previous) => ({ path, loading: true, data: previous.path === path ? previous.data : undefined }))
    request<T>(path, 'GET', undefined, controller.signal).then(
      (data) => { if (!controller.signal.aborted) setState({ path, data }) },
      (error: Error) => {
        if (!controller.signal.aborted) setState({ path, error: error.message })
      },
    )
    return () => controller.abort()
  }, [path, version])

  return { ...(state.path === path ? state : { path, loading: true }), reload, replace }
}
