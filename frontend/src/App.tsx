import { Building2, ChartColumnIncreasing, Columns3, ContactRound, Handshake } from 'lucide-react'
import { lazy, Suspense } from 'react'
import { Link, NavLink, Route, Routes } from 'react-router-dom'
import { PageHeader } from './components/layout'
import { Contacts, ContactDetail } from './features/contacts/screens'
import { Deals, DealDetail } from './features/deals/screens'
import { Organizations, OrganizationDetail } from './features/organizations/screens'
import { Pipeline } from './features/pipeline/Pipeline'

const Dashboard = lazy(() => import('./features/dashboard/Dashboard'))

const sections = [
  { path: '/', title: 'Dashboard', icon: ChartColumnIncreasing },
  { path: '/organizations', title: 'Organizations', icon: Building2 },
  { path: '/contacts', title: 'Contacts', icon: ContactRound },
  { path: '/deals', title: 'Deals', icon: Handshake },
  { path: '/pipeline', title: 'Pipeline', icon: Columns3 },
]

export function App() {
  return <div className="shell">
    <a className="skip-link" href="#main">Skip to content</a>
    <aside className="sidebar">
      <Link className="brand" to="/" aria-label="Accountable dashboard">
        <span className="brand-mark" aria-hidden="true"><i /><i /><i /></span>Accountable
      </Link>
      <nav aria-label="Main">
        {sections.map(({ path, title, icon: Icon }) => <NavLink key={path} to={path} end={path === '/'}>
          <Icon size={17} strokeWidth={1.75} aria-hidden="true" />{title}
        </NavLink>)}
      </nav>
    </aside>
    <main id="main" tabIndex={-1}>
      <Routes>
        <Route path="/" element={<Suspense fallback={<p role="status">Loading…</p>}><Dashboard /></Suspense>} />
        <Route path="/organizations" element={<Organizations />} />
        <Route path="/organizations/:id" element={<OrganizationDetail />} />
        <Route path="/contacts" element={<Contacts />} />
        <Route path="/contacts/:id" element={<ContactDetail />} />
        <Route path="/deals" element={<Deals />} />
        <Route path="/deals/:id" element={<DealDetail />} />
        <Route path="/pipeline" element={<Pipeline />} />
        <Route path="*" element={<><PageHeader title="Page not found" /><Link to="/">Return to dashboard</Link></>} />
      </Routes>
    </main>
  </div>
}
