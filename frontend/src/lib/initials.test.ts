import { expect, test } from 'vitest'
import { initials } from './initials'

test.each([
  ['Dana Lee', 'DL'],
  ['Dana Marie Lee', 'DL'],
  ['Dana', 'DA'],
  ['ada@example.com', 'AD'],
  ['dana lee', 'DL'],
  ['A', 'A'],
])('%s is %s', (name, expected) => {
  expect(initials(name)).toBe(expected)
})
