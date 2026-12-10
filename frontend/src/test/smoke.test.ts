import { expect, test } from 'vitest'

test('runs west of UTC', () => {
  expect(new Date(2026, 0, 1).getTimezoneOffset()).toBeGreaterThan(0)
})
