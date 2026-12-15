import { describe, expect, test } from 'vitest'
import { toAppUser } from './user'

describe('toAppUser', () => {
  test('the name is display_name', () => {
    const user = toAppUser({ id: '1', email: 'dana@example.com', user_metadata: { display_name: 'Dana Lee' } })
    expect(user).toEqual({ id: '1', name: 'Dana Lee', email: 'dana@example.com' })
  })

  test('without a display name, the name is the email', () => {
    expect(toAppUser({ id: '1', email: 'dana@example.com', user_metadata: {} }).name).toBe('dana@example.com')
    expect(toAppUser({ id: '1', email: 'dana@example.com', user_metadata: { display_name: '' } }).name).toBe(
      'dana@example.com',
    )
    expect(toAppUser({ id: '1', email: 'dana@example.com' }).name).toBe('dana@example.com')
  })
})
