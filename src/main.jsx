import { StrictMode, Suspense, lazy } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

// The staff area loads separately so members never download the Supabase client.
const StaffApp = lazy(() => import('./staff/StaffApp.jsx'))
const isStaff = /^\/staff(\/|$)/.test(window.location.pathname)

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {isStaff ? (
      <Suspense fallback={<p className="p-8 text-2xl">Loading…</p>}>
        <StaffApp />
      </Suspense>
    ) : (
      <App />
    )}
  </StrictMode>,
)
