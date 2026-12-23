// Formats français (spec 1.1). Les espaces fines sont remplacées par des espaces insécables,
// car JetBrains Mono ne contient pas les premières.
const withNbsp = (text: string) => text.replaceAll('\u202f', '\u00a0')

const amount = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' })
const roundedAmount = new Intl.NumberFormat('fr-FR', {
  style: 'currency',
  currency: 'EUR',
  maximumFractionDigits: 0,
})
const decimal = new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 2 })

/** 123456 → « 1 234,56 € » */
export const formatEuros = (cents: number) => withNbsp(amount.format(cents / 100))

/** 123456 → « 1 235 € », pour les totaux et les graphiques. */
export const formatTotal = (cents: number) => withNbsp(roundedAmount.format(cents / 100))

/** 123456 → « 1 234,56 », pour préremplir le champ Valeur. */
export const formatValueInput = (cents: number) => withNbsp(decimal.format(cents / 100))

export const formatPercent = (value: number) => `${value}\u00a0%`

/** « 2026-12-22 » → « 22/12/2026 » */
export const formatDate = (iso: string) => iso.slice(0, 10).split('-').reverse().join('/')

/** « 2026-12-22T14:30:00 » → « 14:30 » */
export const formatTime = (iso: string) => iso.slice(11, 16)

/** « 2026-12 » → « déc. » */
export const formatMonth = (month: string) =>
  new Date(`${month}-01T12:00`).toLocaleDateString('fr-FR', { month: 'short' })

/** « 2026-12 » → « décembre 2026 » */
export const formatLongMonth = (month: string) =>
  new Date(`${month}-01T12:00`).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })

/** « 23 décembre » */
export const formatDay = (date: Date) => {
  const day = date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })
  return date.getDate() === 1 ? day.replace(/^1(er)? /, '1er ') : day
}

/** « 1 résultat », « 3 résultats » */
export const plural = (count: number, singular: string, many = `${singular}s`) =>
  `${count} ${count > 1 ? many : singular}`

const pad = (value: number) => String(value).padStart(2, '0')

/** Aujourd'hui, « 2026-12-23 », à l'heure de l'ordinateur. */
export const today = (now = new Date()) =>
  `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`

/** Maintenant, « 2026-12-23T14:30 ». */
export const currentMinute = (now = new Date()) =>
  `${today(now)}T${pad(now.getHours())}:${pad(now.getMinutes())}`
