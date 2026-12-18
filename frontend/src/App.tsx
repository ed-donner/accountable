import { useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import { createBrowserRouter, Outlet } from 'react-router'
import { SignIn } from './auth/SignIn'
import { useAuth } from './auth/useAuth'
import { Rail } from './components/Rail'
import { TopBar } from './components/TopBar'
import ContactDetail from './pages/ContactDetail'
import Contacts from './pages/Contacts'
import Dashboard from './pages/Dashboard'
import DealDetail from './pages/DealDetail'
import Deals from './pages/Deals'
import OrganizationDetail from './pages/OrganizationDetail'
import Organizations from './pages/Organizations'
import Pipeline from './pages/Pipeline'

/** The signed-in app, or the sign-in screen at the same address. */
function Layout() {
  const { user, ready } = useAuth()
  const queryClient = useQueryClient()
  useEffect(() => {
    if (ready && !user) queryClient.clear()
  }, [ready, user, queryClient])

  if (!ready) return null
  if (!user) return <SignIn />
  return (
    <div className="app">
      <Rail />
      <div className="workspace">
        <TopBar />
        <main className="content">
          <Outlet />
        </main>
      </div>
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
