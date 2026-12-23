// Ce qu'il advient des enregistrements liés à celui que l'on supprime (spec 1.1).

const UNRELATED = "Aucun autre enregistrement n'est concerné."

const own = (count: number, singular: string, many: string) =>
  count === 1 ? `Son ${singular}` : `Ses ${count} ${many}`

/** « Ses 2 affaires seront conservées », « Son affaire sera conservée ». */
const deals = (count: number, verb: string, without: string) =>
  `${own(count, 'affaire', 'affaires')} ${count === 1 ? `sera ${verb}` : `seront ${verb}s`}, ${without}.`

const activities = (count: number) =>
  `${own(count, 'activité', 'activités')} ${count === 1 ? 'sera supprimée' : 'seront supprimées'}.`

export function organizationDeletion(counts: { contact_count: number; deal_count: number }): string {
  const { contact_count: people, deal_count: sales } = counts
  if (!people && !sales) return UNRELATED
  if (!people) return deals(sales, 'conservée', 'sans organisation')
  const contacts = own(people, 'contact', 'contacts')
  if (!sales) return `${contacts} ${people === 1 ? 'sera conservé' : 'seront conservés'}, sans organisation.`
  const others = sales === 1 ? 'son affaire' : people === 1 ? `ses ${sales} affaires` : `${sales} affaires`
  return `${contacts} et ${others} seront conservés, sans organisation.`
}

export function contactDeletion(counts: { deal_count: number; activity_count: number }): string {
  const sentences = [
    counts.deal_count > 0 && deals(counts.deal_count, 'conservée', 'sans contact principal'),
    counts.activity_count > 0 && activities(counts.activity_count),
  ].filter(Boolean)
  return sentences.join(' ') || UNRELATED
}

export const dealDeletion = (counts: { activity_count: number }) =>
  counts.activity_count ? activities(counts.activity_count) : UNRELATED
