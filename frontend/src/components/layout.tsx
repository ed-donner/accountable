import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

export function PageHeader({ title, action, subtitle, back }: {
  title: string
  action?: ReactNode
  subtitle?: ReactNode
  back?: { to: string; label: string }
}) {
  return <header className="page-header">
    <div>
      {back && <Link className="back-link" to={back.to}>← {back.label}</Link>}
      <h1>{title}</h1>
      {subtitle && <div className="page-subtitle">{subtitle}</div>}
    </div>
    {action}
  </header>
}

export function LoadState({ error, retry }: { error?: string; retry: () => void }) {
  return <div className="panel" role={error ? 'alert' : 'status'}>
    {error ? <>{error} <button type="button" onClick={retry}>Retry</button></> : 'Loading…'}
  </div>
}

export function Details({ fields }: { fields: [string, ReactNode][] }) {
  return <dl className="details">
    {fields.map(([label, value]) => <div key={label}>
      <dt>{label}</dt>
      <dd>{value || '—'}</dd>
    </div>)}
  </dl>
}
