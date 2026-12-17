import { Building2, DollarSign, LayoutGrid, SquareKanban, Users, type LucideIcon } from 'lucide-react'
import { NavLink } from 'react-router'
import type { MessageKey } from '../i18n/catalogs/en'
import { useT } from '../i18n/useT'
import './Rail.css'

const ITEMS: { to: string; label: MessageKey; icon: LucideIcon; end?: boolean }[] = [
  { to: '/', label: 'nav.home', icon: LayoutGrid, end: true },
  { to: '/organizations', label: 'nav.organizations', icon: Building2 },
  { to: '/contacts', label: 'nav.contacts', icon: Users },
  { to: '/deals', label: 'nav.deals', icon: DollarSign },
  { to: '/pipeline', label: 'nav.pipeline', icon: SquareKanban },
]

/** The slim Midnight icon rail linking to the five sections. */
export function Rail() {
  const { t } = useT()
  return (
    <nav className="rail" aria-label={t('nav.sections')}>
      <span className="rail-logo" aria-label="Accountable">
        A
      </span>
      {ITEMS.map(({ to, label, icon: Icon, end }) => (
        <NavLink key={to} to={to} end={end} className="rail-item">
          <span className="rail-tile">
            <Icon size={20} strokeWidth={1.75} aria-hidden />
          </span>
          <small>{t(label)}</small>
        </NavLink>
      ))}
    </nav>
  )
}
