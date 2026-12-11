import { describe, expect, test } from 'vitest'
import {
  daysLate,
  formatDate,
  formatDateTime,
  formatShortDate,
  formatWhen,
  money,
  moneyCompact,
  toISODate,
  websiteUrl,
} from './format'

describe('money', () => {
  test('full', () => {
    expect(money(48500)).toBe('$48,500')
    expect(money(464075.5)).toBe('$464,076')
    expect(money(0)).toBe('$0')
  })
  test('compact', () => {
    expect(moneyCompact(1_200_000)).toBe('$1.2M')
    expect(moneyCompact(614_000)).toBe('$614K')
    expect(moneyCompact(1_740_000)).toBe('$1.74M')
    expect(moneyCompact(155_500)).toBe('$156K')
    expect(moneyCompact(54_625)).toBe('$55K')
  })
})

describe('dates, west of UTC', () => {
  test('the tests run in a time zone behind UTC', () => {
    expect(new Date(2026, 2, 4).getTimezoneOffset()).toBeGreaterThan(0)
  })
  test('formatDate keeps the day', () => {
    expect(formatDate('2026-03-04')).toBe('Mar 4, 2026')
    expect(formatShortDate('2026-12-31')).toBe('Dec 31')
  })
  test('toISODate is local', () => {
    expect(toISODate(new Date(2026, 0, 1, 23, 30))).toBe('2026-01-01')
  })
  test('date and time', () => {
    expect(formatDateTime('2026-03-04T14:30:00')).toBe('Mar 4, 2:30 PM')
  })
  test('days late', () => {
    expect(daysLate('2026-12-05', '2026-12-09')).toBe(4)
    expect(daysLate('2026-12-10', '2026-12-09')).toBe(0)
    expect(daysLate('2026-03-07', '2026-03-09')).toBe(2)
  })
  test('when', () => {
    const now = new Date(2026, 11, 9, 16, 0)
    expect(formatWhen('2026-12-09T14:00:00', now)).toBe('2 hours ago')
    expect(formatWhen('2026-12-08T09:00:00', now)).toBe('Yesterday')
    expect(formatWhen('2026-12-07T09:00:00', now)).toBe('Dec 7')
  })
})

describe('websiteUrl', () => {
  test('adds https:// to a bare address', () => expect(websiteUrl('acme.example')).toBe('https://acme.example'))
  test('keeps an address that has its scheme', () =>
    expect(websiteUrl('http://acme.example')).toBe('http://acme.example'))
  test('never makes a javascript: link', () =>
    expect(websiteUrl('javascript:alert(1)')).toBe('https://javascript:alert(1)'))
})
