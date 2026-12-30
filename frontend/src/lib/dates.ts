import { format, parseISO, type Locale } from "date-fns";

/** How a language writes dates: date-fns patterns, and its locale for month names. */
export type DateFormats = { locale?: Locale; date: string; shortDate: string; dateTime: string };

export const ENGLISH_DATES: DateFormats = { date: "MMM d, yyyy", shortDate: "MMM d", dateTime: "MMM d, h:mm a" };

export function formatDate(value: string, formats = ENGLISH_DATES): string {
  return format(parseISO(value), formats.date, { locale: formats.locale });
}

export function formatShortDate(value: string, formats = ENGLISH_DATES): string {
  return format(parseISO(value), formats.shortDate, { locale: formats.locale });
}

export function formatDateTime(value: string, formats = ENGLISH_DATES): string {
  return format(parseISO(value), formats.dateTime, { locale: formats.locale });
}

/** The month of a month such as 2026-10, or of a date, in full: October. */
export function formatMonth(month: string, formats = ENGLISH_DATES): string {
  return format(parseISO(month), "MMMM", { locale: formats.locale });
}

/** The month of a month such as 2026-10, shortened for the charts: Oct. */
export function formatMonthShort(month: string, formats = ENGLISH_DATES): string {
  return format(parseISO(month), "MMM", { locale: formats.locale });
}

/** Today as a plain date, in the computer's own time zone. */
export function todayIso(now: Date = new Date()): string {
  return format(now, "yyyy-MM-dd");
}
