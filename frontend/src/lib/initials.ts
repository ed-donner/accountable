/** The letters in the user's button: first and last word of a name, or the first two letters of one word or email. */
export function initials(nameOrEmail: string): string {
  const text = nameOrEmail.split('@')[0].trim()
  const words = text.split(/\s+/).filter(Boolean)
  const letters = words.length > 1 ? words[0][0] + words[words.length - 1][0] : (words[0] ?? '').slice(0, 2)
  return letters.toUpperCase()
}
