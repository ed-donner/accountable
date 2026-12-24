import type { UseQueryResult } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { isNotFound } from '../api/client'
import { usePageTitle } from '../lib/hooks'

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="state">
      <h2>{title}</h2>
      {children}
    </div>
  )
}

export const Loading = () => (
  <div className="state loading" role="status">
    Chargement…
  </div>
)

export function NotFound({
  children = "Cet enregistrement n'existe pas ou a été supprimé.",
}: {
  children?: ReactNode
}) {
  usePageTitle('Introuvable')
  return (
    <div className="state">
      <h1>Introuvable</h1>
      <p>{children}</p>
      <Link className="button" to="/">
        Revenir au tableau de bord
      </Link>
    </div>
  )
}

function LoadError({ error, retry }: { error: Error; retry: () => void }) {
  return (
    <div className="state" role="alert">
      <h2>Les données ne sont pas disponibles</h2>
      <p>{error.message}</p>
      <button className="button" type="button" onClick={retry}>
        Réessayer
      </button>
    </div>
  )
}

/** Affiche le contenu d'une requête, ou son chargement, ou son erreur. */
export function QueryView<T>({ query, children }: { query: UseQueryResult<T>; children: (data: T) => ReactNode }) {
  if (isNotFound(query.error)) return <NotFound />
  if (query.data !== undefined) return children(query.data)
  if (query.error) return <LoadError error={query.error} retry={() => void query.refetch()} />
  return <Loading />
}
