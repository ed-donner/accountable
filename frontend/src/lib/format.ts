/** Formatting for money and dates. Date-only strings are never parsed with `new Date(string)`. */

const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })
const compact = (digits: number) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    notation: 'compact',
    maximumFractionDigits: digits,
  })
const usdThousands = compact(0)
const usdMillions = compact(2)
const dateFmt = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
const shortDateFmt = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' })
const timeFmt = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' })
const weekdayFmt = new Intl.DateTimeFormat('en-US', {
  weekday: 'short',
  month: 'short',
  day: 'numeric',
  year: 'numeric',
})

export const money = (value: number) => usd.format(Math.round(value))
/** "$55K", "$1.74M": whole thousands, millions to two places, as in the mockup. */
export const moneyCompact = (value: number) => (Math.abs(value) >= 999_500 ? usdMillions : usdThousands).format(value)
export const percent = (fraction: number) => `${Math.round(fraction * 100)}%`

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

export const formatDate = (iso: string) => dateFmt.format(parseDate(iso))
export const formatShortDate = (iso: string) => shortDateFmt.format(parseDate(iso))
export const formatLongToday = (iso: string) => weekdayFmt.format(parseDate(iso))

export function formatDateTime(iso: string): string {
  const date = parseDateTime(iso)
  return `${shortDateFmt.format(date)}, ${timeFmt.format(date)}`
}

/** Whole days from `from` to `to`, both `YYYY-MM-DD`. */
export function daysBetween(from: string, to: string): number {
  return Math.round((parseDate(to).getTime() - parseDate(from).getTime()) / 86_400_000)
}

/** Days a date is past `today`, or 0. */
export const daysLate = (iso: string, today: string) => Math.max(daysBetween(iso, today), 0)

/** "2 hours ago", "Yesterday" or "Mar 4", for recent entries. */
export function formatWhen(iso: string, now: Date = new Date()): string {
  const at = parseDateTime(iso)
  const days = daysBetween(toISODate(at), toISODate(now))
  if (days === 0) {
    const minutes = Math.max(Math.round((now.getTime() - at.getTime()) / 60_000), 0)
    if (minutes < 1) return 'Just now'
    if (minutes < 60) return `${minutes} min ago`
    const hours = Math.round(minutes / 60)
    return hours === 1 ? '1 hour ago' : `${hours} hours ago`
  }
  if (days === 1) return 'Yesterday'
  return shortDateFmt.format(at)
}

/** A link for a website as typed, adding `https://` when it has no scheme. */
export const websiteUrl = (website: string) => (/^https?:\/\//.test(website) ? website : `https://${website}`)
