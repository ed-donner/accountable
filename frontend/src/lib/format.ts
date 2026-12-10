import { differenceInCalendarDays, format, parseISO } from 'date-fns'

const money = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
})
const moneyCents = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})
const compact = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  notation: 'compact',
  maximumFractionDigits: 1,
})

/** "$48,500 USD"; cents only when they aren't zero (§5.2). */
export function formatMoney(dollars: number): string {
  const hasCents = Math.round(dollars * 100) % 100 !== 0
  return `${(hasCents ? moneyCents : money).format(dollars)} USD`
}

/** "$1.2M" for chart axes and tight spots; the caller states USD nearby. */
export function formatMoneyCompact(dollars: number): string {
  return compact.format(dollars)
}

export function formatPercent(value: number): string {
  return `${Math.round(value)}%`
}

function toDate(value: string | Date): Date {
  return typeof value === 'string' ? parseISO(value) : value
}

/** "12 Mar 2026" */
export function formatDate(value: string | Date | null | undefined): string {
  return value ? format(toDate(value), 'd MMM yyyy') : '—'
}

/** "14 Mar" */
export function formatShortDate(value: string | Date): string {
  return format(toDate(value), 'd MMM')
}

/** "14:30" */
export function formatTime(value: string | Date): string {
  return format(toDate(value), 'HH:mm')
}

export function daysBetween(from: string | Date, to: string | Date): number {
  return differenceInCalendarDays(toDate(to), toDate(from))
}

/** Follow-up wording: "Due today", "Due tomorrow", "Due in 3 days", "1 day overdue", "3 days overdue". */
export function relativeDue(date: string, today: string | Date = new Date()): string {
  const d = daysBetween(today, date)
  if (d === 0) return 'Due today'
  if (d === 1) return 'Due tomorrow'
  if (d > 1) return `Due in ${d} days`
  return `${-d} ${d === -1 ? 'day' : 'days'} overdue`
}

/** Local date as YYYY-MM-DD. */
export function isoDate(date: Date = new Date()): string {
  return format(date, 'yyyy-MM-dd')
}

export function initials(name: string | null | undefined): string {
  if (!name) return ''
  const parts = name.trim().split(/\s+/)
  return ((parts[0]?.[0] ?? '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase()
}

export function plural(count: number, one: string, many = `${one}s`): string {
  return `${count.toLocaleString('en-US')} ${count === 1 ? one : many}`
}

/** An email split so it wraps at the "@" rather than mid-word in narrow tables. */
export function emailParts(email: string | null): [string, string] | null {
  if (!email) return null
  const at = email.indexOf('@')
  return at < 0 ? [email, ''] : [email.slice(0, at), email.slice(at)]
}
