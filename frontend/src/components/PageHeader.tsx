import type { ReactNode } from 'react'
import { Link } from 'react-router'

interface Props {
  title: ReactNode
  actions?: ReactNode
  crumb?: { to: string; label: string }
}

export function PageHeader({ title, actions, crumb }: Props) {
  return (
    <header className="page-header">
      <div>
        {crumb && (
          <div className="breadcrumb">
            <Link to={crumb.to}>{crumb.label}</Link> /
          </div>
        )}
        <h1>{title}</h1>
      </div>
      {actions && <div className="actions">{actions}</div>}
    </header>
  )
}
