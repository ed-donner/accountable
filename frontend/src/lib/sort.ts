export type SortValue = string | number | null | undefined

const collator = new Intl.Collator('fr', { sensitivity: 'base', numeric: true })

/** Une valeur vide devient `undefined`, que TanStack Table place en dernier dans les deux sens. */
export const sortable = (value: SortValue) => (value === '' || value === null ? undefined : value)

/** Ordre croissant. Les textes suivent l'ordre alphabétique français. */
export const compare = (a: string | number, b: string | number) =>
  typeof a === 'number' && typeof b === 'number' ? a - b : collator.compare(String(a), String(b))
