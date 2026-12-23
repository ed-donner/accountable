import type { ReactNode } from 'react'

/** Les champs d'un enregistrement. Un champ vide affiche un tiret. */
export function Details({ items }: { items: { label: string; value: ReactNode; className?: string }[] }) {
  return (
    <section className="panel">
      <h2 className="sr-only">Informations</h2>
      <dl className="details">
        {items.map(({ label, value, className }) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd className={className}>{value || '–'}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
