import { describe, expect, it } from 'vitest'
import {
  formatDate,
  formatMoney,
  formatMoneyCompact,
  formatPercent,
  formatShortDate,
  formatTime,
  initials,
  relativeDue,
} from './format'

describe('money', () => {
  it('always shows the currency, and cents only when not zero', () => {
    expect(formatMoney(48500)).toBe('$48,500 USD')
    expect(formatMoney(19.99)).toBe('$19.99 USD')
    expect(formatMoney(19.5)).toBe('$19.50 USD')
    expect(formatMoney(0)).toBe('$0 USD')
  })
  it('has a compact form for charts', () => {
    expect(formatMoneyCompact(1234567)).toBe('$1.2M')
    expect(formatMoneyCompact(48500)).toBe('$48.5K')
  })
})

describe('numbers, dates and times', () => {
  it('formats percentages', () => expect(formatPercent(75)).toBe('75%'))
  it('formats dates', () => {
    expect(formatDate('2026-03-12')).toBe('12 Mar 2026')
    expect(formatDate(null)).toBe('—')
    expect(formatShortDate('2026-03-14')).toBe('14 Mar')
  })
  it('formats times', () => expect(formatTime('2026-03-12T14:30:00')).toBe('14:30'))
  it('makes initials', () => {
    expect(initials('Priya Shah')).toBe('PS')
    expect(initials('Cher')).toBe('C')
    expect(initials(null)).toBe('')
  })
})

describe('relative follow-up wording', () => {
  const today = '2026-03-10'
  it.each([
    ['2026-03-10', 'Due today'],
    ['2026-03-11', 'Due tomorrow'],
    ['2026-03-14', 'Due in 4 days'],
    ['2026-03-09', '1 day overdue'],
    ['2026-03-07', '3 days overdue'],
  ])('%s → %s', (date, text) => expect(relativeDue(date, today)).toBe(text))
})
