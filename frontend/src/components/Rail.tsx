import { Building2, DollarSign, LayoutGrid, SquareKanban, Users } from 'lucide-react'
import { NavLink } from 'react-router'
import './Rail.css'

const ITEMS = [
  { to: '/', label: 'Home', icon: LayoutGrid, end: true },
  { to: '/organizations', label: 'Orgs', icon: Building2 },
  { to: '/contacts', label: 'Contacts', icon: Users },
  { to: '/deals', label: 'Deals', icon: DollarSign },
  { to: '/pipeline', label: 'Pipeline', icon: SquareKanban },
]

/** The slim Midnight icon rail linking to the five sections. */
export function Rail() {
  return (
    <nav className="rail" aria-label="Sections">
      <span className="rail-logo" aria-label="Accountable">
        A
      </span>
      {ITEMS.map(({ to, label, icon: Icon, end }) => (
        <NavLink key={to} to={to} end={end} className="rail-item">
          <span className="rail-tile">
            <Icon size={20} strokeWidth={1.75} aria-hidden />
          </span>
          <small>{label}</small>
        </NavLink>
      ))}
    </nav>
  )
}
