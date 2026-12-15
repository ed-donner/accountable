import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { supabase } from '../auth/supabase'
import { api, ApiError } from './client'

vi.mock('../auth/supabase', () => ({
  supabase: { auth: { getSession: vi.fn(), signOut: vi.fn() } },
}))

const session = { data: { session: { access_token: 'the-token' } } }
const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone

beforeEach(() => vi.mocked(supabase.auth.getSession).mockResolvedValue(session as never))
afterEach(() => vi.restoreAllMocks())

const respond = (response: Response) => vi.spyOn(globalThis, 'fetch').mockResolvedValue(response)

describe('api', () => {
  test('GETs a path under /api and returns its JSON, signed in, with the time zone', async () => {
    const fetch = respond(new Response(JSON.stringify([{ id: 1 }])))
    expect(await api('/deals')).toEqual([{ id: 1 }])
    expect(fetch).toHaveBeenCalledWith('/api/deals', {
      method: 'GET',
      headers: { Authorization: 'Bearer the-token', 'X-Timezone': timeZone },
      body: undefined,
    })
  })

  test('sends a body as JSON', async () => {
    const fetch = respond(new Response(JSON.stringify({ id: 1 })))
    await api('/deals', { method: 'POST', body: { name: 'Big order' } })
    expect(fetch).toHaveBeenCalledWith('/api/deals', {
      method: 'POST',
      headers: { Authorization: 'Bearer the-token', 'X-Timezone': timeZone, 'Content-Type': 'application/json' },
      body: '{"name":"Big order"}',
    })
  })

  test('without a session it sends no token', async () => {
    vi.mocked(supabase.auth.getSession).mockResolvedValue({ data: { session: null } } as never)
    const fetch = respond(new Response('[]'))
    await api('/deals')
    expect(fetch).toHaveBeenCalledWith('/api/deals', expect.objectContaining({ headers: { 'X-Timezone': timeZone } }))
  })

  test('an empty reply is undefined', async () => {
    respond(new Response(null, { status: 204 }))
    expect(await api('/deals/1', { method: 'DELETE' })).toBeUndefined()
  })

  test('a failure throws the backend’s message and status', async () => {
    respond(new Response(JSON.stringify({ detail: 'Deal not found.' }), { status: 404 }))
    const error = await api('/deals/9').catch((e: unknown) => e)
    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({ message: 'Deal not found.', status: 404 })
    expect(supabase.auth.signOut).not.toHaveBeenCalled()
  })

  test('a 401 signs the person out and still shows the server’s message', async () => {
    respond(new Response(JSON.stringify({ detail: 'Sign in to continue.' }), { status: 401 }))
    await expect(api('/deals')).rejects.toMatchObject({ message: 'Sign in to continue.', status: 401 })
    expect(supabase.auth.signOut).toHaveBeenCalledWith({ scope: 'local' })
  })

  test('a failure without a message, or without JSON, says something went wrong', async () => {
    respond(new Response(JSON.stringify({ detail: [{ msg: 'bad' }] }), { status: 422 }))
    await expect(api('/deals')).rejects.toThrow('Something went wrong. Try again.')
    respond(new Response('Bad gateway', { status: 502 }))
    await expect(api('/deals')).rejects.toMatchObject({ message: 'Something went wrong. Try again.', status: 502 })
  })
})
