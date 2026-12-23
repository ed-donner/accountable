/** Texte comparable sans majuscules, accents ni ligatures. */
export const normalize = (text: string) =>
  text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replaceAll('œ', 'oe')
    .replaceAll('æ', 'ae')

/** Vrai si chaque mot cherché se trouve dans l'un des champs. */
export function matches(query: string, fields: (string | null | undefined)[]): boolean {
  const text = normalize(fields.filter(Boolean).join('\n'))
  return normalize(query)
    .split(/\s+/)
    .every((word) => text.includes(word))
}
