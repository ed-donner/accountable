import { afterEach, describe, expect, test, vi } from 'vitest'
import { api, ApiError } from './client'

afterEach(() => vi.restoreAllMocks())

const respond = (response: Response) => vi.spyOn(globalThis, 'fetch').mockResolvedValue(response)

describe('api', () => {
  test('GETs a path under /api and returns its JSON', async () => {
    const fetch = respond(new Response(JSON.stringify([{ id: 1 }])))
    expect(await api('/deals')).toEqual([{ id: 1 }])
    expect(fetch).toHaveBeenCalledWith('/api/deals', { method: 'GET', headers: undefined, body: undefined })
  })

  test('sends a body as JSON', async () => {
    const fetch = respond(new Response(JSON.stringify({ id: 1 })))
    await api('/deals', { method: 'POST', body: { name: 'Big order' } })
    expect(fetch).toHaveBeenCalledWith('/api/deals', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{"name":"Big order"}',
    })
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
  })

  test('a failure without a message, or without JSON, says something went wrong', async () => {
    respond(new Response(JSON.stringify({ detail: [{ msg: 'bad' }] }), { status: 422 }))
    await expect(api('/deals')).rejects.toThrow('Something went wrong. Try again.')
    respond(new Response('Bad gateway', { status: 502 }))
    await expect(api('/deals')).rejects.toMatchObject({ message: 'Something went wrong. Try again.', status: 502 })
  })
})
