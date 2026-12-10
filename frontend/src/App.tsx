import { createBrowserRouter, Outlet } from 'react-router'
import { Rail } from './components/Rail'
import ContactDetail from './pages/ContactDetail'
import Contacts from './pages/Contacts'
import Dashboard from './pages/Dashboard'
import DealDetail from './pages/DealDetail'
import Deals from './pages/Deals'
import OrganizationDetail from './pages/OrganizationDetail'
import Organizations from './pages/Organizations'
import Pipeline from './pages/Pipeline'

function Layout() {
  return (
    <div className="app">
      <Rail />
      <main className="content">
        <Outlet />
      </main>
    </div>
  )
}

export const router = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      { path: '/', element: <Dashboard /> },
      { path: '/organizations', element: <Organizations /> },
      { path: '/organizations/:id', element: <OrganizationDetail /> },
      { path: '/contacts', element: <Contacts /> },
      { path: '/contacts/:id', element: <ContactDetail /> },
      { path: '/deals', element: <Deals /> },
      { path: '/deals/:id', element: <DealDetail /> },
      { path: '/pipeline', element: <Pipeline /> },
    ],
  },
])
