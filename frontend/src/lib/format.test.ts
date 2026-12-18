import { describe, expect, test } from 'vitest'
import { CATALOGS } from '../i18n/catalogs'
import { LANGUAGES, type Language } from '../i18n/languages'
import { translate } from '../i18n/translate'
import { daysLate, formatWhen, makeFormat, toISODate, websiteUrl } from './format'

const { money, moneyCompact, formatDate, formatShortDate, formatDateTime } = makeFormat('en-US')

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
    expect(whenIn('en', '2026-12-09T14:00:00', now)).toBe('2 hours ago')
    expect(whenIn('en', '2026-12-08T09:00:00', now)).toBe('Yesterday')
    expect(whenIn('en', '2026-12-07T09:00:00', now)).toBe('Dec 7')
  })
})

const whenIn = (language: Language, iso: string, now: Date) => {
  const locale = LANGUAGES.find((l) => l.key === language)!.locale
  const t = (key: Parameters<typeof translate>[2], values?: Parameters<typeof translate>[3]) =>
    translate(CATALOGS[language], locale, key, values)
  return formatWhen(iso, t, makeFormat(locale), now)
}

describe.each(LANGUAGES)('formatting in $name', ({ key, locale }) => {
  const fmt = makeFormat(locale)

  test('money is whole US dollars written the way Intl writes them', () => {
    const expected = new Intl.NumberFormat(locale, { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })
    expect(fmt.money(48500)).toBe(expected.format(48500))
    expect(fmt.money(48500)).toContain('$')
  })

  test('a date has its month name in the language', () => {
    const month = new Intl.DateTimeFormat(locale, { month: 'short' }).format(new Date(2026, 2, 4))
    expect(fmt.formatDate('2026-03-04')).toContain(month)
    expect(fmt.formatShortDate('2026-03-04')).toContain(month)
  })

  test('a time is 12-hour in English and 24-hour in the others', () => {
    const time = fmt.formatDateTime('2026-03-04T14:30:00')
    if (key === 'en') expect(time).toMatch(/2:30\s?PM/)
    else expect(time).toMatch(/14[:.]30/)
  })

  test('the compact form holds 55 for 55,000', () => {
    expect(fmt.moneyCompact(54_625)).toContain('55')
  })

  test('when: just now, minutes, hours, yesterday and a date', () => {
    const now = new Date(2026, 11, 9, 16, 0)
    expect(whenIn(key, '2026-12-09T15:59:40', now)).toBe(CATALOGS[key]['when.justNow'])
    expect(whenIn(key, '2026-12-09T15:30:00', now)).toContain('30')
    expect(whenIn(key, '2026-12-09T15:00:00', now)).toContain('1')
    expect(whenIn(key, '2026-12-09T14:00:00', now)).toContain('2')
    expect(whenIn(key, '2026-12-08T09:00:00', now)).toBe(CATALOGS[key]['when.yesterday'])
    expect(whenIn(key, '2026-12-07T09:00:00', now)).toBe(fmt.formatShortDate('2026-12-07'))
  })
})

describe('the English forms', () => {
  test('one hour and many hours', () => {
    const now = new Date(2026, 11, 9, 16, 0)
    expect(whenIn('en', '2026-12-09T15:00:00', now)).toBe('1 hour ago')
    expect(whenIn('en', '2026-12-09T15:30:00', now)).toBe('30 min ago')
  })
})

describe('websiteUrl', () => {
  test('adds https:// to a bare address', () => expect(websiteUrl('acme.example')).toBe('https://acme.example'))
  test('keeps an address that has its scheme', () =>
    expect(websiteUrl('http://acme.example')).toBe('http://acme.example'))
  test('never makes a javascript: link', () =>
    expect(websiteUrl('javascript:alert(1)')).toBe('https://javascript:alert(1)'))
})
