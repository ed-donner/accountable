import { expect, test, vi } from 'vitest'
import { fakeServer } from '../test/helpers'
import { api, isNotFound } from './client'

const failure = (request: Promise<unknown>) =>
  request.then(
    () => expect.unreachable('la demande aurait dû échouer'),
    (error: unknown) => error,
  )

test('une saisie refusée porte le message de chaque champ', async () => {
  fakeServer({ 'POST /contacts': [422, { errors: { name: 'Saisissez un nom.' } }] })
  const error = await failure(api('POST', '/contacts', { name: '' }))
  expect(error).toMatchObject({ status: 422, errors: { name: 'Saisissez un nom.' }, message: 'Saisissez un nom.' })
  expect(isNotFound(error)).toBe(false)
})

test('un refus sans explication a tout de même un message', async () => {
  fakeServer({ 'GET /contacts/9': [404, {}] })
  const error = await failure(api('GET', '/contacts/9'))
  expect(error).toMatchObject({ message: 'La demande a été refusée.' })
  expect(isNotFound(error)).toBe(true)
})

test('une suppression ne renvoie rien', async () => {
  fakeServer({ 'DELETE /contacts/1': [204] })
  await expect(api('DELETE', '/contacts/1')).resolves.toBeUndefined()
})

test('une réponse vide de Vite signale un serveur arrêté', async () => {
  fakeServer({ 'GET /contacts': [500] })
  expect(await failure(api('GET', '/contacts'))).toMatchObject({
    message: expect.stringContaining('Accountable ne répond pas.'),
  })
})

test('une demande annulée n’est pas prise pour un serveur arrêté', async () => {
  vi.stubGlobal('fetch', () => Promise.reject(new DOMException('', 'AbortError')))
  const error = await failure(api('GET', '/contacts'))
  expect(error).toMatchObject({ name: 'AbortError' })
})
