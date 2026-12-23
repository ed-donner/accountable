import { QueryClientProvider } from '@tanstack/react-query'
import { Briefcase, Building2, LayoutDashboard, SquareKanban, Users } from 'lucide-react'
import { useState } from 'react'
import { NavLink, Outlet, RouterProvider, ScrollRestoration, createBrowserRouter } from 'react-router'
import { Toaster } from 'sonner'
import { createQueryClient } from './api/queries'
import { NotFound } from './components/states'
import { ContactPage } from './contacts/ContactPage'
import { ContactsTable } from './contacts/ContactsTable'
import { Dashboard } from './dashboard/Dashboard'
import { DealFormProvider } from './deals/DealFormProvider'
import { DealPage } from './deals/DealPage'
import { DealsTable } from './deals/DealsTable'
import { OrganizationPage } from './organizations/OrganizationPage'
import { OrganizationsTable } from './organizations/OrganizationsTable'
import { PipelineBoard } from './pipeline/PipelineBoard'

const SECTIONS = [
  { to: '/', label: 'Tableau de bord', Icon: LayoutDashboard },
  { to: '/organisations', label: 'Organisations', Icon: Building2 },
  { to: '/contacts', label: 'Contacts', Icon: Users },
  { to: '/affaires', label: 'Affaires', Icon: Briefcase },
  { to: '/pipeline', label: 'Pipeline', Icon: SquareKanban },
]

function Layout() {
  return (
    <DealFormProvider>
      <div className="shell">
        <aside className="sidebar">
          <div className="brand">Accountable</div>
          <nav aria-label="Sections">
            {SECTIONS.map(({ to, label, Icon }) => (
              <NavLink key={to} to={to} end={to === '/'}>
                <Icon size={18} aria-hidden />
                {label}
              </NavLink>
            ))}
          </nav>
        </aside>
        <main tabIndex={-1}>
          <Outlet />
        </main>
      </div>
      <Toaster
        position="bottom-center"
        expand
        visibleToasts={2}
        containerAriaLabel="Messages"
        toastOptions={{ unstyled: true, classNames: { toast: 'toast' } }}
      />
      <ScrollRestoration />
    </DealFormProvider>
  )
}

const router = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      { path: '/', element: <Dashboard /> },
      { path: '/organisations', element: <OrganizationsTable /> },
      { path: '/organisations/:id', element: <OrganizationPage /> },
      { path: '/contacts', element: <ContactsTable /> },
      { path: '/contacts/:id', element: <ContactPage /> },
      { path: '/affaires', element: <DealsTable /> },
      { path: '/affaires/:id', element: <DealPage /> },
      { path: '/pipeline', element: <PipelineBoard /> },
      { path: '*', element: <NotFound>Cette page n'existe pas.</NotFound> },
    ],
  },
])

export function App() {
  const [queryClient] = useState(createQueryClient)
  return (
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  )
}
