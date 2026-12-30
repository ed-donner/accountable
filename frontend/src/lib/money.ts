/** The Intl locale whose amounts keep the short forms Accountable always had (G6). */
export const ENGLISH_LOCALE = "en-US";

export function money(value: number, locale = ENGLISH_LOCALE): string {
  if (locale === ENGLISH_LOCALE) return `$${value.toLocaleString(ENGLISH_LOCALE)}`;
  return new Intl.NumberFormat(locale, { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(value);
}

/** Shortened with the currency, for chart axes: $40k and $1.2M in English, Intl's compact form in other languages. */
export function shortMoney(value: number, locale = ENGLISH_LOCALE): string {
  if (locale === ENGLISH_LOCALE) {
    if (value >= 1_000_000) return `$${+(value / 1_000_000).toFixed(2)}M`;
    if (value >= 1000) return `$${+(value / 1000).toFixed(1)}k`;
    return `$${value}`;
  }
  return new Intl.NumberFormat(locale, { style: "currency", currency: "USD", notation: "compact" }).format(value);
}

/** A count of things. English has always shown counts without separators. */
export function count(value: number, locale = ENGLISH_LOCALE): string {
  return locale === ENGLISH_LOCALE ? String(value) : new Intl.NumberFormat(locale).format(value);
}

/** A whole percentage, such as 40% in English and 40 % in German. */
export function percent(value: number, locale = ENGLISH_LOCALE): string {
  if (locale === ENGLISH_LOCALE) return `${value}%`;
  return new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 0 }).format(value / 100);
}
