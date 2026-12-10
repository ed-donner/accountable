import { format, parse } from 'date-fns'

/** "2026-03" → "Mar", or "Mar 2026" in full. */
export function monthLabel(month: string, full = false): string {
  return format(parse(month, 'yyyy-MM', new Date()), full ? 'MMM yyyy' : 'MMM')
}
