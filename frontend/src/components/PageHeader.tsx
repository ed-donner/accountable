import type { ReactNode } from 'react'

type Props = { title: string; subtitle?: ReactNode; children?: ReactNode }

/** The page title with an optional subtitle, and the page's main actions on the right. */
export function PageHeader({ title, subtitle, children }: Props) {
  return (
    <header className="page-header">
      <div style={{ display: 'flex', alignItems: 'baseline', minWidth: 0 }}>
        <h1>{title}</h1>
        {subtitle && <span className="subtitle">{subtitle}</span>}
      </div>
      {children && <div className="actions">{children}</div>}
    </header>
  )
}
