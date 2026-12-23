import { ChevronLeft } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { usePageTitle } from '../lib/hooks'

export function PageHeader({
  title,
  tagline,
  parent,
  badge,
  children,
}: {
  title: string
  tagline?: string
  parent?: { to: string; label: string }
  badge?: ReactNode
  children?: ReactNode
}) {
  usePageTitle(title)
  return (
    <div className="page-header">
      <div>
        {parent && (
          <Link className="breadcrumb link" to={parent.to}>
            <ChevronLeft size={15} aria-hidden />
            {parent.label}
          </Link>
        )}
        <div className="page-title">
          <h1>{title}</h1>
          {badge}
        </div>
        {tagline && <p className="tagline">{tagline}</p>}
      </div>
      <div className="page-actions">{children}</div>
    </div>
  )
}
