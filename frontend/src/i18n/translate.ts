/** Turns a catalog message into text: fills `{name}` values and picks the form for a count. */

export type Message = string | { one: string; other: string }
export type Catalog = Record<string, Message>
export type Values = Record<string, string | number>

function pick(message: Message, locale: string, values: Values): string {
  if (typeof message === 'string') return message
  const form = new Intl.PluralRules(locale).select(Number(values.count))
  return form === 'one' ? message.one : message.other
}

/** The text for `key`. A value the message mentions but `values` lacks stays visible as `{name}`. */
export function translate(catalog: Catalog, locale: string, key: string, values: Values = {}): string {
  return pick(catalog[key], locale, values).replace(/\{(\w+)\}/g, (whole, name: string) =>
    name in values ? String(values[name]) : whole,
  )
}
