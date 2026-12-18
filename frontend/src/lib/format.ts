/** Formatting for money and dates. Date-only strings are never parsed with `new Date(string)`. */

import type { Translate } from '../i18n/useT'

export type Format = ReturnType<typeof makeFormat>

/** The formatters for a locale such as `de-DE`. Money is always US dollars. */
export function makeFormat(locale: string) {
  const currency = { style: 'currency', currency: 'USD' } as const
  const usd = new Intl.NumberFormat(locale, { ...currency, maximumFractionDigits: 0 })
  const compact = (digits: number) =>
    new Intl.NumberFormat(locale, { ...currency, notation: 'compact', maximumFractionDigits: digits })
  const usdThousands = compact(0)
  const usdMillions = compact(2)
  const dateFmt = new Intl.DateTimeFormat(locale, { month: 'short', day: 'numeric', year: 'numeric' })
  const shortDateFmt = new Intl.DateTimeFormat(locale, { month: 'short', day: 'numeric' })
  const timeFmt = new Intl.DateTimeFormat(locale, { hour: 'numeric', minute: '2-digit' })
  const weekdayFmt = new Intl.DateTimeFormat(locale, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
  const percentFmt = new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 0 })
  const numberFmt = new Intl.NumberFormat(locale)

  return {
    money: (value: number) => usd.format(Math.round(value)),
    /** "$55K", "$1.74M": whole thousands, millions to two places, as in the mockup. */
    moneyCompact: (value: number) =>
      Math.abs(value) >= 999_500 ? usdMillions.format(value) : usdThousands.format(Math.round(value / 1000) * 1000),
    percent: (fraction: number) => percentFmt.format(fraction),
    number: (value: number) => numberFmt.format(value),
    formatDate: (iso: string) => dateFmt.format(parseDate(iso)),
    formatShortDate: (iso: string) => shortDateFmt.format(parseDate(iso)),
    formatLongToday: (iso: string) => weekdayFmt.format(parseDate(iso)),
    formatDateTime(iso: string): string {
      const date = parseDateTime(iso)
      return `${shortDateFmt.format(date)}, ${timeFmt.format(date)}`
    },
  }
}

/** A local Date from `YYYY-MM-DD`. */
export function parseDate(iso: string): Date {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number)
  return new Date(y, m - 1, d)
}

/** A local Date from `YYYY-MM-DDTHH:MM[:SS]`, the backend's local date and time. */
export function parseDateTime(iso: string): Date {
  const [day, time = '00:00'] = iso.split('T')
  const [h, min, s = 0] = time.split(':').map(Number)
  const date = parseDate(day)
  date.setHours(h, min, Math.floor(s))
  return date
}

/** `YYYY-MM-DD` for a local Date. */
export function toISODate(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/** `YYYY-MM-DDTHH:MM` for a local Date, as a datetime-local input wants it. */
export function toISODateTime(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${toISODate(date)}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

export const todayISO = () => toISODate(new Date())

/** Whole days from `from` to `to`, both `YYYY-MM-DD`. */
export function daysBetween(from: string, to: string): number {
  return Math.round((parseDate(to).getTime() - parseDate(from).getTime()) / 86_400_000)
}

/** Days a date is past `today`, or 0. */
export const daysLate = (iso: string, today: string) => Math.max(daysBetween(iso, today), 0)

/** "2 hours ago", "Yesterday" or "Mar 4", for recent entries. */
export function formatWhen(
  iso: string,
  t: Translate,
  { formatShortDate }: Pick<Format, 'formatShortDate'>,
  now: Date = new Date(),
): string {
  const at = parseDateTime(iso)
  const days = daysBetween(toISODate(at), toISODate(now))
  if (days === 0) {
    const minutes = Math.max(Math.round((now.getTime() - at.getTime()) / 60_000), 0)
    if (minutes < 1) return t('when.justNow')
    if (minutes < 60) return t('when.minutes', { count: minutes })
    return t('when.hours', { count: Math.round(minutes / 60) })
  }
  if (days === 1) return t('when.yesterday')
  return formatShortDate(toISODate(at))
}

/** A link for a website as typed, adding `https://` when it has no scheme. */
export const websiteUrl = (website: string) => (/^https?:\/\//.test(website) ? website : `https://${website}`)
