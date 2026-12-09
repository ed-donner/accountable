import { Route, Routes } from 'react-router'
import { Toaster } from 'sonner'
import { Rail } from './components/Rail'
import { Dashboard } from './pages/Dashboard'
import { Pipeline } from './pages/Pipeline'
import { Deals } from './pages/Deals'
import { DealPage } from './pages/DealPage'
import { Contacts } from './pages/Contacts'
import { ContactPage } from './pages/ContactPage'
import { Organizations } from './pages/Organizations'
import { OrganizationPage } from './pages/OrganizationPage'
import { NotFound } from './pages/NotFound'

export function App() {
  return (
    <div className="app">
      <Rail />
      <main className="main">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/pipeline" element={<Pipeline />} />
          <Route path="/deals" element={<Deals />} />
          <Route path="/deals/:id" element={<DealPage />} />
          <Route path="/contacts" element={<Contacts />} />
          <Route path="/contacts/:id" element={<ContactPage />} />
          <Route path="/organizations" element={<Organizations />} />
          <Route path="/organizations/:id" element={<OrganizationPage />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <Toaster position="bottom-center" toastOptions={{ style: { fontFamily: 'var(--font-sans)' } }} />
    </div>
  )
}
